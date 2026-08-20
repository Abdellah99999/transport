import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: shipmentId } = await params
    const shipment = await DatabaseHelpers.getShipmentById(Number.parseInt(shipmentId as string))

    if (!shipment) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 })
    }

    return NextResponse.json({ shipment })
  } catch (error) {
    console.error("[Shipment] Error fetching shipment:", error)
    return NextResponse.json({ error: "Failed to fetch shipment" }, { status: 500 })
  }
}

// PUT /api/shipments/[id] - Update shipment
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: shipmentId } = await params
    const data = await request.json()

    const updated = await DatabaseHelpers.updateShipment(Number.parseInt(shipmentId as string), data)

    return NextResponse.json({ shipment: updated })
  } catch (error) {
    console.error("[Shipment] Error updating shipment:", error)
    return NextResponse.json({ error: "Failed to update shipment" }, { status: 500 })
  }
}

// DELETE /api/shipments/[id] - Delete/Cancel shipment
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: shipmentId } = await params

    const deleted = await DatabaseHelpers.deleteShipment(Number.parseInt(shipmentId as string))

    return NextResponse.json({ shipment: deleted })
  } catch (error) {
    console.error("[Shipment] Error deleting shipment:", error)
    return NextResponse.json({ error: "Failed to delete shipment" }, { status: 500 })
  }
}

// POST /api/shipments/[id]/rate - Rate a delivery
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: shipmentId } = await params
    const { rating, comment } = await request.json()

    // TODO: Store rating in delivery_notes table
    // For now, just acknowledge the request
    return NextResponse.json({ success: true, message: "Rating recorded" })
  } catch (error) {
    console.error("[Shipment] Error rating shipment:", error)
    return NextResponse.json({ error: "Failed to rate shipment" }, { status: 500 })
  }
}
