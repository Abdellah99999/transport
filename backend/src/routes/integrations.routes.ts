import { Router, Request, Response } from "express"
import { verifyHmacSignature } from "../middlewares/hmac"

export const integrationsRouter = Router()

const API_INTEGRATIONS = new Map<string, any>([
  [
    "tizla_live_shop_b2b_casa_8899",
    {
      client_id: 18,
      merchant_name: "Boutique Express SARL",
      webhook_secret: "whsec_b2b_casa_secret_key_2026",
      platform: "woocommerce",
    },
  ],
  [
    "tizla_test_key_dev_2026",
    {
      client_id: 14,
      merchant_name: "Test Store Maroc",
      webhook_secret: "whsec_test_secret_2026",
      platform: "custom",
    },
  ],
])

integrationsRouter.post("/orders", (req: Request, res: Response) => {
  const apiKey = (req.headers["x-api-key"] || req.headers.authorization?.replace("Bearer ", "")) as string
  const signature = (req.headers["x-tizla-signature"] || req.headers["x-hub-signature-256"]) as string

  const integration = API_INTEGRATIONS.get(apiKey)
  if (!integration) {
    return res.status(401).json({ error: "Clé API marchande invalide" })
  }

  if (signature) {
    const rawBody = JSON.stringify(req.body)
    const isValid = verifyHmacSignature(rawBody, signature, integration.webhook_secret)
    if (!isValid) {
      return res.status(401).json({ error: "Signature HMAC-SHA256 invalide" })
    }
  }

  const { customer_name, customer_phone, customer_city, customer_address, package_items, cod_amount } = req.body

  if (!customer_name || !customer_phone || !customer_city || !customer_address) {
    return res.status(400).json({ error: "Champs obligatoires manquants" })
  }

  const tracking_code = `TIZ-${Math.floor(100000 + Math.random() * 900000)}`
  const order_id = Date.now()

  return res.status(201).json({
    success: true,
    order_id,
    tracking_code,
    status: "pending",
    confirmation_status: "pending_confirmation",
    merchant: integration.merchant_name,
    message: "Commande e-commerce ingérée avec succès dans la file de confirmation",
  })
})
