import { NextResponse } from "next/server"
import pool from "@/lib/mysql"
import { RowDataPacket } from "mysql2"

// Liste minimale des transporteurs actifs, utilisée par le dashboard agence
// pour assigner un manifeste. Ne renvoie que les champs nécessaires à l'affichage
// (pas d'email/téléphone/hash de mot de passe comme le ferait /api/admin/users).
export async function GET() {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, first_name, last_name, city FROM users WHERE user_type IN ('transporter', 'courier') AND status = 'active' ORDER BY first_name"
    )
    return NextResponse.json({ transporters: rows })
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch transporters" }, { status: 500 })
  }
}
