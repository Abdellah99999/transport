import { type NextRequest, NextResponse } from "next/server"

// GET /api/agency/clients - List account clients
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const agencyId = searchParams.get("agency_id")

    // TODO: Fetch account clients from database
    const clients = [
      {
        id: 1,
        business_name: "Boutique Express",
        contact_name: "Mohammed El Khiary",
        email: "contact@boutique-express.ma",
        credit_limit: 5000,
        credit_used: 1250,
        status: "active"
      }
    ]

    return NextResponse.json({ clients })
  } catch (error) {
    console.error("[Agency Clients] Error fetching clients:", error)
    return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 })
  }
}

// POST /api/agency/clients - Create account client
export async function POST(request: NextRequest) {
  try {
    const clientData = await request.json()

    if (!clientData.business_name || !clientData.contact_name) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // TODO: Create account client in database
    const newClient = {
      id: Math.floor(Math.random() * 1000),
      ...clientData,
      credit_used: 0,
      status: "active",
      created_at: new Date().toISOString()
    }

    return NextResponse.json({ client: newClient }, { status: 201 })
  } catch (error) {
    console.error("[Agency Clients] Error creating client:", error)
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 })
  }
}
