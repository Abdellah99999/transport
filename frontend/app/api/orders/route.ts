import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { OrderCreateSchema } from "@/lib/validations/orders"
import { getUserFromRequest, hasPermission } from "@/lib/auth/rbac"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("client_id")
    const status = searchParams.get("status")
    const scope = searchParams.get("scope")
    const driverId = searchParams.get("driver_id")

    let orders
    if (clientId) {
      orders = await DatabaseHelpers.getOrdersByClientId(Number.parseInt(clientId))
    } else if (driverId) {
      orders = await DatabaseHelpers.getOrdersByDriver(Number.parseInt(driverId))
    } else if (status === "all" || scope === "admin") {
      orders = await DatabaseHelpers.getAllOrders()
    } else if (status === "available") {
      orders = await DatabaseHelpers.getAvailableOrders()
    } else {
      orders = await DatabaseHelpers.getAvailableOrders()
    }

    return NextResponse.json({ orders: orders || [] })
  } catch (error) {
    console.error("[Orders] Error fetching orders:", error)
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)

    // SÉCURITÉ : auparavant, une requête non authentifiée passait ce contrôle sans
    // aucune vérification (la condition `user && ...` s'évalue à false si user est
    // null), et la commande était attribuée par défaut au client_id=1. N'importe qui
    // pouvait ainsi créer des commandes au nom d'un autre client.
    if (!user) {
      return NextResponse.json({ error: "Authentification requise pour créer une commande" }, { status: 401 })
    }
    if (!hasPermission(user, "orders", "create")) {
      return NextResponse.json({ error: "Permission refusée pour créer une commande" }, { status: 403 })
    }

    const rawData = await request.json()

    // 1. Validation stricte Zod & Sanitization
    const validation = OrderCreateSchema.safeParse(rawData)
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Données de commande invalides",
          details: validation.error.errors.map((e) => ({ path: e.path.join("."), message: e.message })),
        },
        { status: 400 }
      )
    }

    const data = validation.data
    // Un agent d'agence/admin peut saisir un BL pour le compte d'un client
    // (data.client_id fourni explicitement) ; sinon la commande appartient à
    // l'utilisateur connecté (cas d'un client/marchand qui commande lui-même).
    const clientId = data.client_id || user.id

    const result = await DatabaseHelpers.createOrder({
      client_id: clientId,
      agency_a_id: (rawData.agency_a_id as number) || (user as any).agency_id || undefined,
      pickup_address: data.pickup_address,
      pickup_city: data.pickup_city,
      delivery_address: data.delivery_address,
      delivery_city: data.delivery_city,
      recipient_name: data.recipient_name,
      recipient_phone: data.recipient_phone,
      package_description: data.package_description,
      package_weight: data.package_weight,
      package_type: data.package_type,
      delivery_fee: data.delivery_fee,
      cod_amount: data.cod_amount,
      payment_method: data.payment_method,
      notes: data.notes,
    })

    // Création de notification
    try {
      await DatabaseHelpers.createNotification({
        user_id: clientId,
        title: "Nouvelle Commande",
        message: `Votre commande #${result.id} a été créée avec succès (${data.package_description}).`,
        type: "order",
      })
    } catch {
      // Ignorer si la notification échoue
    }

    return NextResponse.json({
      success: true,
      order_id: result.id,
      tracking_code: result.tracking_code,
      message: "Commande créée avec succès",
    }, { status: 201 })
  } catch (error) {
    console.error("[Orders] Error creating order:", error)
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 })
  }
}
