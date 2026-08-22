import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { requireRole } from "@/lib/auth/require-role"

const ALLOWED = ["agency", "agency_agent", "admin", "super_admin"]

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ALLOWED)
  if (auth instanceof NextResponse) return auth
  try {
    const { searchParams } = new URL(request.url)
    const agencyId = searchParams.get("agency_id")
    if (!agencyId) {
      return NextResponse.json({ error: "agency_id requis" }, { status: 400 })
    }
    const sectors = await DatabaseHelpers.getSectorsByAgency(Number(agencyId))
    return NextResponse.json({ sectors })
  } catch (error) {
    return NextResponse.json({ error: "Échec de récupération des secteurs" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ALLOWED)
  if (auth instanceof NextResponse) return auth
  try {
    const { agency_id, name } = await request.json()
    if (!agency_id || !name) {
      return NextResponse.json({ error: "agency_id et name requis" }, { status: 400 })
    }
    const id = await DatabaseHelpers.createSector(agency_id, name)
    return NextResponse.json({ success: true, id })
  } catch (error) {
    return NextResponse.json({ error: "Échec de création du secteur" }, { status: 500 })
  }
}
