import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

// GET /api/driver/missions - Get available missions for driver
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const driverId = searchParams.get("driver_id")
    const status = searchParams.get("status")

    if (status === "available") {
      // Get pending orders that can be picked up
      const orders = await DatabaseHelpers.getAvailableOrders()
      return NextResponse.json({ missions: orders })
    }

    if (driverId) {
      // Get orders assigned to this driver
      const orders = await DatabaseHelpers.getOrdersByDriver(Number.parseInt(driverId))
      return NextResponse.json({ missions: orders })
    }

    return NextResponse.json({ missions: [] })
  } catch (error) {
    console.error("[Driver Missions] Error fetching missions:", error)
    return NextResponse.json({ error: "Failed to fetch missions" }, { status: 500 })
  }
}

// POST /api/driver/missions - Accept a mission
export async function POST(request: NextRequest) {
  try {
    const { orderId, driverId } = await request.json()

    // Update order to assign to driver
    const updated = await DatabaseHelpers.updateOrderStatus(orderId, "assigned", {
      driver_id: driverId
    })

    return NextResponse.json({ mission: updated }, { status: 201 })
  } catch (error) {
    console.error("[Driver Missions] Error accepting mission:", error)
    return NextResponse.json({ error: "Failed to accept mission" }, { status: 500 })
  }
}
