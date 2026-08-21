import { type NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import pool from "@/lib/mysql"
import { RowDataPacket } from "mysql2"

const ACCESS_TOKEN_SECRET = process.env.JWT_SECRET || "tizla_super_secret_access_jwt_key_2026_morocco"

// Renvoie l'utilisateur réellement authentifié à partir du cookie httpOnly "access_token".
// Ne JAMAIS faire confiance à localStorage côté client pour l'identité ou le rôle :
// ce endpoint est la seule source fiable, car le cookie ne peut pas être falsifié
// depuis le navigateur (httpOnly + signature JWT vérifiée serveur).
export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value
  if (!token) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 })
  }

  let payload: any
  try {
    payload = jwt.verify(token, ACCESS_TOKEN_SECRET)
  } catch {
    return NextResponse.json({ error: "Session expirée" }, { status: 401 })
  }

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, email, first_name, last_name, phone, user_type, role, agency_id, city, status FROM users WHERE id = ? LIMIT 1",
      [payload.id]
    )
    if (rows && rows.length > 0) {
      return NextResponse.json({ user: rows[0] })
    }
  } catch {
    // DB indisponible -> on retombe sur le contenu du token (comptes démo)
  }

  const { iat, exp, ...rest } = payload
  return NextResponse.json({ user: rest })
}
