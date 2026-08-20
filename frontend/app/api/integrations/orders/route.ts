import { type NextRequest, NextResponse } from "next/server"
import { getIntegrationByApiKey, type ExternalOrderPayload } from "@/lib/integrations/ecommerce"
import { verifyHmacSignature } from "@/lib/integrations/hmac"
import { confirmationQueue } from "@/lib/confirmation/workflow"

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text()
    const apiKey = request.headers.get("x-api-key") || request.headers.get("authorization")?.replace("Bearer ", "")
    const signature =
      request.headers.get("x-tizla-signature") ||
      request.headers.get("x-hub-signature-256") ||
      request.headers.get("x-wc-webhook-signature") ||
      request.headers.get("x-shopify-hmac-sha256")

    const integration = getIntegrationByApiKey(apiKey)

    if (!integration) {
      return NextResponse.json(
        {
          error: "Clé API marchande invalide ou inexistante. Veuillez vérifier l'en-tête 'X-API-Key'.",
        },
        { status: 401 }
      )
    }

    // 🔒 Vérification de la signature cryptographique HMAC-SHA256 si signature fournie
    if (signature) {
      const isShopify = integration.platform === "shopify"
      const isValidHmac = verifyHmacSignature(
        rawBody,
        signature,
        integration.webhook_secret,
        isShopify ? "base64" : "hex"
      )

      if (!isValidHmac) {
        return NextResponse.json(
          {
            error: "Signature HMAC-SHA256 invalide. La requête a été rejetée pour des raisons de sécurité.",
          },
          { status: 401 }
        )
      }
    }

    let body: ExternalOrderPayload
    try {
      body = JSON.parse(rawBody)
    } catch {
      return NextResponse.json({ error: "Format JSON invalide" }, { status: 400 })
    }

    if (!body.customer_name || !body.customer_phone || !body.customer_city || !body.customer_address) {
      return NextResponse.json(
        { error: "Champs obligatoires manquants: customer_name, customer_phone, customer_city, customer_address" },
        { status: 400 }
      )
    }

    // Création de la commande Tizla
    const trackingCode = `TIZ-${Math.floor(100000 + Math.random() * 900000)}`
    const orderId = Date.now()

    // Enregistrement dans la file de confirmation COD avec séparation stricte des statuts
    confirmationQueue.set(orderId, {
      order_id: orderId,
      tracking_code: trackingCode,
      client_id: integration.client_id,
      customer_name: body.customer_name,
      customer_phone: body.customer_phone,
      delivery_city: body.customer_city,
      delivery_address: body.customer_address,
      package_description: body.package_items || "Commande e-commerce",
      cod_amount: Number(body.cod_amount) || 0,
      confirmation_status: "pending_confirmation",
      confirmation_attempt_count: 0,
      attempts: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    return NextResponse.json(
      {
        success: true,
        order_id: orderId,
        tracking_code: trackingCode,
        status: "pending",
        confirmation_status: "pending_confirmation",
        merchant: integration.merchant_name,
        message: "Commande e-commerce importée et placée en file de confirmation.",
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("[Integrations Orders] Error:", error)
    return NextResponse.json({ error: "Erreur traitement commande externe" }, { status: 500 })
  }
}
