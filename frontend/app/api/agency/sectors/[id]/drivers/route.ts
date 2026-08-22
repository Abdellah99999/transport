import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { requireRole } from "@/lib/auth/require-role"

const ALLOWED = ["agency", "agency_agent", "admin", "super_admin"]

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(request, ALLOWED)
  if (auth instanceof NextResponse) return auth
  try {
    const { driver_id } = await request.json()
    if (!driver_id) {
      return NextResponse.json({ error: "driver_id requis" }, { status: 400 })
    }
    await DatabaseHelpers.assignDriverToSector(driver_id, Number(params.id))
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Échec de l'assignation" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(request, ALLOWED)
  if (auth instanceof NextResponse) return auth
  try {
    const { searchParams } = new URL(request.url)
    const driverId = searchParams.get("driver_id")
    if (!driverId) {
      return NextResponse.json({ error: "driver_id requis" }, { status: 400 })
    }
    await DatabaseHelpers.removeDriverFromSector(Number(driverId), Number(params.id))
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Échec du retrait" }, { status: 500 })
  }
}
