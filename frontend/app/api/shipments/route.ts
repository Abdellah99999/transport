import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

// GET /api/shipments?status=all|pending|delivered|in_transit|cancelled
// GET /api/shipments?client_id=123
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("client_id")
    const status = searchParams.get("status")

    let shipments
    if (clientId) {
      shipments = await DatabaseHelpers.getOrdersByClientId(Number.parseInt(clientId))
    } else if (status === "all") {
      shipments = await DatabaseHelpers.getAllOrders()
    } else if (status) {
      shipments = await DatabaseHelpers.getShipmentsByStatus(status)
    } else {
      shipments = await DatabaseHelpers.getAvailableOrders()
    }

    return NextResponse.json({ shipments })
  } catch (error) {
    console.error("[Shipments] Error fetching shipments:", error)
    return NextResponse.json({ error: "Failed to fetch shipments" }, { status: 500 })
  }
}

// POST /api/shipments - Create new shipment
export async function POST(request: NextRequest) {
  try {
    const shipmentData = await request.json()

    // Validate required fields
    if (!shipmentData.client_id || !shipmentData.pickup_address || !shipmentData.delivery_address) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!shipmentData.package_description || shipmentData.package_description.trim() === "") {
      return NextResponse.json(
        { error: "Package description is required" },
        { status: 400 }
      )
    }

    const newShipment = await DatabaseHelpers.createShipment({
      client_id: shipmentData.client_id,
      pickup_address: shipmentData.pickup_address,
      delivery_address: shipmentData.delivery_address,
      package_description: shipmentData.package_description,
      package_weight: shipmentData.package_weight || 1,
      delivery_fee: shipmentData.delivery_fee || 25,
      notes: shipmentData.notes || "",
      status: "pending"
    })

    return NextResponse.json({ shipment: newShipment }, { status: 201 })
  } catch (error) {
    console.error("[Shipments] Error creating shipment:", error)
    return NextResponse.json({ error: "Failed to create shipment" }, { status: 500 })
  }
}
