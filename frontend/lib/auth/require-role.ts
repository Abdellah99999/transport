import { type NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"

const ACCESS_TOKEN_SECRET = process.env.JWT_SECRET || "tizla_super_secret_access_jwt_key_2026_morocco"

export interface AuthedUser {
  id: number
  role: string
}

// Vérifie le cookie access_token et exige l'un des rôles fournis.
// Retourne l'utilisateur authentifié, ou une NextResponse d'erreur à renvoyer
// directement si l'authentification échoue.
export function requireRole(request: NextRequest, allowedRoles: string[]): AuthedUser | NextResponse {
  const token = request.cookies.get("access_token")?.value
  if (!token) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 })
  }

  try {
    const payload: any = jwt.verify(token, ACCESS_TOKEN_SECRET)
    const role = payload.role || payload.user_type
    if (!allowedRoles.includes(role)) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 })
    }
    return { id: payload.id, role }
  } catch {
    return NextResponse.json({ error: "Session expirée" }, { status: 401 })
  }
}
