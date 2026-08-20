import { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"

const JWT_SECRET = process.env.JWT_SECRET || "tizla_delivery_jwt_secret_key_2026_super_secure_992211"

export interface AuthUser {
  id: number
  email: string
  role: string
  user_type: string
  first_name?: string
  last_name?: string
  agency_id?: number
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  const cookieToken = req.headers.cookie
    ?.split(";")
    .find((c) => c.trim().startsWith("access_token="))
    ?.split("=")[1]

  const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken

  if (!token) {
    return res.status(401).json({ error: "Authentification requise" })
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser
    ;(req as any).user = decoded
    next()
  } catch (err) {
    return res.status(401).json({ error: "Token invalide ou expiré" })
  }
}

export function requireRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as AuthUser
    if (!user) {
      return res.status(401).json({ error: "Authentification requise" })
    }

    const currentRole = user.role || user.user_type
    if (!allowedRoles.includes(currentRole) && currentRole !== "super_admin" && currentRole !== "admin") {
      return res.status(403).json({ error: "Accès refusé pour ce rôle" })
    }

    next()
  }
}
