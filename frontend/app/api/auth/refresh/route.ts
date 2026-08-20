import { type NextRequest, NextResponse } from "next/server"
import { verifyRefreshToken, generateTokens, setAuthCookies } from "@/lib/auth/jwt"
import pool from "@/lib/mysql"
import { RowDataPacket } from "mysql2"

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get("refresh_token")?.value

    if (!refreshToken) {
      return NextResponse.json({ error: "Refresh token manquant" }, { status: 401 })
    }

    const payload = verifyRefreshToken(refreshToken)
    if (!payload) {
      return NextResponse.json({ error: "Refresh token invalide ou expiré" }, { status: 401 })
    }

    // Récupération de l'utilisateur pour rafraîchir les informations
    let user: any = null
    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        "SELECT id, email, user_type, first_name, last_name, agency_id FROM users WHERE id = ? LIMIT 1",
        [payload.id]
      )
      if (rows && rows.length > 0) {
        user = rows[0]
      }
    } catch {
      // Fallback
      user = { id: payload.id, email: payload.email, user_type: "client" }
    }

    if (!user) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 401 })
    }

    const tokens = generateTokens(user)
    const response = NextResponse.json({
      success: true,
      user,
      message: "Token rafraîchi avec succès",
    })

    return setAuthCookies(response, tokens)
  } catch (error) {
    console.error("[auth/refresh] Error:", error)
    return NextResponse.json({ error: "Erreur lors du rafraîchissement du token" }, { status: 500 })
  }
}
