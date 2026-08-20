import jwt from "jsonwebtoken"
import { NextResponse } from "next/server"

const ACCESS_TOKEN_SECRET = process.env.JWT_SECRET || "tizla_super_secret_access_jwt_key_2026_morocco"
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || "tizla_super_secret_refresh_jwt_key_2026_morocco"

export interface UserJwtPayload {
  id: number
  email: string
  user_type: string
  role?: string
  first_name?: string
  last_name?: string
  agency_id?: number
}

export function generateTokens(payload: UserJwtPayload) {
  const cleanPayload = {
    id: payload.id,
    email: payload.email,
    user_type: payload.user_type,
    role: payload.role || payload.user_type,
    first_name: payload.first_name,
    last_name: payload.last_name,
    agency_id: payload.agency_id,
  }

  // Access Token: 15 minutes
  const accessToken = jwt.sign(cleanPayload, ACCESS_TOKEN_SECRET, {
    expiresIn: "15m",
  })

  // Refresh Token: 7 days
  const refreshToken = jwt.sign(
    { id: payload.id, email: payload.email, type: "refresh" },
    REFRESH_TOKEN_SECRET,
    { expiresIn: "7d" }
  )

  return { accessToken, refreshToken }
}

export function verifyAccessToken(token: string): UserJwtPayload | null {
  try {
    return jwt.verify(token, ACCESS_TOKEN_SECRET) as UserJwtPayload
  } catch {
    return null
  }
}

export function verifyRefreshToken(token: string): { id: number; email: string } | null {
  try {
    return jwt.verify(token, REFRESH_TOKEN_SECRET) as { id: number; email: string }
  } catch {
    return null
  }
}

export function setAuthCookies(
  response: NextResponse,
  tokens: { accessToken: string; refreshToken: string }
) {
  const isProduction = process.env.NODE_ENV === "production"

  // Access Token Cookie (15 min)
  response.cookies.set({
    name: "access_token",
    value: tokens.accessToken,
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60, // 15 min
  })

  // Refresh Token Cookie (7 jours)
  response.cookies.set({
    name: "refresh_token",
    value: tokens.refreshToken,
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  })

  return response
}

export function clearAuthCookies(response: NextResponse) {
  const isProduction = process.env.NODE_ENV === "production"

  response.cookies.set({
    name: "access_token",
    value: "",
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  })

  response.cookies.set({
    name: "refresh_token",
    value: "",
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  })

  return response
}
