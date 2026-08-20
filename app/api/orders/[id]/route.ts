import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const orderId = Number.parseInt(params.id)
    const orders = await DatabaseHelpers.getAllOrders()
    const order = orders.find((o: any) => Number(o.id) === orderId)

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    return NextResponse.json({ order })
  } catch (error) {
    console.error("[v0] Error fetching order:", error)
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const orderId = Number.parseInt(params.id)
    const updateData = await request.json()

    if (updateData.status) {
      await DatabaseHelpers.updateOrderStatus(orderId, updateData.status)
    }

    if (updateData.driver_id) {
      await DatabaseHelpers.assignOrderToDriver(orderId, updateData.driver_id)
    }

    return NextResponse.json({
      success: true,
      message: "Commande mise à jour avec succès",
    })
  } catch (error) {
    console.error("[v0] Error updating order:", error)
    const msg = (error as any)?.message || String(error)
    if (msg.includes("Order not found")) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 })
  }
}
