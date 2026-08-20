import { type NextRequest, NextResponse } from "next/server"
import { IncidentCreateSchema } from "@/lib/validations/incidents"
import { getUserFromRequest, hasPermission } from "@/lib/auth/rbac"

// In-memory incidents store for mock/fallback
const mockIncidents: any[] = [
  {
    id: 1,
    order_id: 21,
    incident_type: "recipient_absent",
    description: "Destinataire absent lors du premier passage",
    priority: "medium",
    status: "open",
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    order_id: 22,
    incident_type: "damaged_package",
    description: "Emballage légèrement endommagé pendant le transport",
    priority: "high",
    status: "open",
    created_at: new Date().toISOString(),
  },
]

// GET /api/incidents - List all incidents
export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (user && !hasPermission(user, "incidents", "list")) {
      return NextResponse.json({ error: "Permission refusée" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const orderId = searchParams.get("order_id")

    let filtered = mockIncidents
    if (status && status !== "all") {
      filtered = filtered.filter((i) => i.status === status)
    }
    if (orderId) {
      filtered = filtered.filter((i) => String(i.order_id) === orderId)
    }

    return NextResponse.json({ incidents: filtered })
  } catch (error) {
    console.error("[Incidents] Error fetching incidents:", error)
    return NextResponse.json({ error: "Failed to fetch incidents" }, { status: 500 })
  }
}

// POST /api/incidents - Create new incident
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (user && !hasPermission(user, "incidents", "create")) {
      return NextResponse.json({ error: "Permission refusée pour déclarer un incident" }, { status: 403 })
    }

    const rawData = await request.json()

    // Validation Zod
    const validation = IncidentCreateSchema.safeParse(rawData)
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Données d'incident invalides",
          details: validation.error.errors.map((e) => ({ path: e.path.join("."), message: e.message })),
        },
        { status: 400 }
      )
    }

    const data = validation.data
    const newIncident = {
      id: Date.now(),
      order_id: data.order_id,
      reported_by: data.reported_by || user?.id,
      agency_id: data.agency_id || user?.agency_id,
      incident_type: data.incident_type,
      description: data.description,
      priority: data.priority,
      photo_proof_url: data.photo_proof_url,
      status: "open",
      created_at: new Date().toISOString(),
    }

    mockIncidents.push(newIncident)

    return NextResponse.json({
      success: true,
      incident: newIncident,
      message: "Incident enregistré avec succès",
    }, { status: 201 })
  } catch (error) {
    console.error("[Incidents] Error creating incident:", error)
    return NextResponse.json({ error: "Failed to create incident" }, { status: 500 })
  }
}
