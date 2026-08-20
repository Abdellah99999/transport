import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

// GET /api/agencies - List all agencies
export async function GET(request: NextRequest) {
  try {
    const agencies = await DatabaseHelpers.getAgencies()
    return NextResponse.json({ agencies })
  } catch (error) {
    console.error("[Agencies] Error fetching agencies:", error)
    return NextResponse.json({ error: "Failed to fetch agencies" }, { status: 500 })
  }
}

// POST /api/agencies - Create new agency
export async function POST(request: NextRequest) {
  try {
    const agencyData = await request.json()

    // TODO: Create agency in database
    const newAgency = {
      id: Math.floor(Math.random() * 1000),
      ...agencyData,
      is_active: true
    }

    return NextResponse.json({ agency: newAgency }, { status: 201 })
  } catch (error) {
    console.error("[Agencies] Error creating agency:", error)
    return NextResponse.json({ error: "Failed to create agency" }, { status: 500 })
  }
}
