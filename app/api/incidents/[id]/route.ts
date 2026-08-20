import { type NextRequest, NextResponse } from "next/server"

// GET /api/incidents/[id] - Get incident details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: incidentId } = await params

    // TODO: Fetch incident from database
    const incident = {
      id: Number.parseInt(incidentId as string),
      shipment_id: 1,
      type: "absence",
      description: "Client not available",
      status: "open",
      created_at: new Date().toISOString()
    }

    return NextResponse.json({ incident })
  } catch (error) {
    console.error("[Incident] Error fetching incident:", error)
    return NextResponse.json({ error: "Failed to fetch incident" }, { status: 500 })
  }
}

// PUT /api/incidents/[id] - Update incident (resolve)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: incidentId } = await params
    const updateData = await request.json()

    // TODO: Update incident in database
    const updated = {
      id: Number.parseInt(incidentId as string),
      status: updateData.status || "resolved",
      resolution: updateData.resolution || "",
      resolved_at: new Date().toISOString()
    }

    return NextResponse.json({ incident: updated })
  } catch (error) {
    console.error("[Incident] Error updating incident:", error)
    return NextResponse.json({ error: "Failed to update incident" }, { status: 500 })
  }
}
