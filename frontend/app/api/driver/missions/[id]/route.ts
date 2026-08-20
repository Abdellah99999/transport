import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

// GET /api/driver/missions/[id] - Get mission details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: missionId } = await params
    const mission = await DatabaseHelpers.getOrderById(Number.parseInt(missionId as string))

    if (!mission) {
      return NextResponse.json({ error: "Mission not found" }, { status: 404 })
    }

    return NextResponse.json({ mission })
  } catch (error) {
    console.error("[Driver Mission] Error fetching mission:", error)
    return NextResponse.json({ error: "Failed to fetch mission" }, { status: 500 })
  }
}

// POST /api/driver/missions/[id]/confirm-pickup - Confirm pickup
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: missionId } = await params
    const { proofType, proofData } = await request.json()

    // Update order status to picked_up
    const updated = await DatabaseHelpers.updateOrderStatus(
      Number.parseInt(missionId as string),
      "picked_up",
      { updated_at: new Date() }
    )

    return NextResponse.json({ mission: updated })
  } catch (error) {
    console.error("[Driver Mission] Error confirming pickup:", error)
    return NextResponse.json({ error: "Failed to confirm pickup" }, { status: 500 })
  }
}

// PUT /api/driver/missions/[id]/complete - Complete delivery
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: missionId } = await params
    const { proofType, paymentMethod, paymentAmount } = await request.json()

    // Update order status to delivered
    const updated = await DatabaseHelpers.updateOrderStatus(
      Number.parseInt(missionId as string),
      "delivered",
      { 
        updated_at: new Date(),
        notes: `Proof: ${proofType}, Payment: ${paymentMethod}`
      }
    )

    return NextResponse.json({ mission: updated })
  } catch (error) {
    console.error("[Driver Mission] Error completing delivery:", error)
    return NextResponse.json({ error: "Failed to complete delivery" }, { status: 500 })
  }
}
