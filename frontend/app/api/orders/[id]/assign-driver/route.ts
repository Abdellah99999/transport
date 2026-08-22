import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { requireRole } from "@/lib/auth/require-role"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(request, ["agency", "agency_agent", "admin", "super_admin"])
  if (auth instanceof NextResponse) return auth
  try {
    const { driver_id, sector_id } = await request.json()
    if (!driver_id) {
      return NextResponse.json({ error: "driver_id requis" }, { status: 400 })
    }
    await DatabaseHelpers.assignDeliveryToDriver(Number(params.id), driver_id, sector_id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Échec de l'assignation du colis" }, { status: 500 })
  }
}
