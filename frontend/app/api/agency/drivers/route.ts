import { NextRequest, NextResponse } from "next/server"
import pool from "@/lib/mysql"
import { RowDataPacket } from "mysql2"
import { requireRole } from "@/lib/auth/require-role"

// Liste les livreurs rattachés à l'agence de l'utilisateur connecté, pour
// l'assignation aux secteurs de livraison. Scopé par agence (contrairement à
// /api/admin/users qui renvoie tout le monde) pour qu'une agence ne voie pas
// les livreurs d'une autre agence.
export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["agency", "agency_agent", "admin", "super_admin"])
  if (auth instanceof NextResponse) return auth

  try {
    const { searchParams } = new URL(request.url)
    const agencyId = searchParams.get("agency_id")
    if (!agencyId) {
      return NextResponse.json({ error: "agency_id requis" }, { status: 400 })
    }
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, first_name, last_name, phone FROM users WHERE user_type = 'driver' AND agency_id = ? AND status = 'active' ORDER BY first_name",
      [agencyId]
    )
    return NextResponse.json({ drivers: rows })
  } catch (error) {
    return NextResponse.json({ error: "Échec de récupération des livreurs" }, { status: 500 })
  }
}
