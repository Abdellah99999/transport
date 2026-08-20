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
    
    // RBAC validation si un utilisateur est connecté
    if (user && !hasPermission(user, "orders", "create")) {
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
    const clientId = data.client_id || user?.id || 1

    const result = await DatabaseHelpers.createOrder({
      client_id: clientId,
      pickup_address: data.pickup_address,
      delivery_address: data.delivery_address,
      package_description: data.package_description,
      package_weight: data.package_weight,
      delivery_fee: data.delivery_fee,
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
