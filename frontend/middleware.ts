import { NextRequest, NextResponse } from "next/server"
import { jwtVerify } from "jose"

// Doit être identique au secret utilisé dans lib/auth/jwt.ts
const ACCESS_TOKEN_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "tizla_super_secret_access_jwt_key_2026_morocco"
)

// Association préfixe de route -> rôles autorisés (user_type / role du JWT)
const PROTECTED_ROUTES: { prefix: string; roles: string[] }[] = [
  { prefix: "/super-admin", roles: ["super_admin"] },
  { prefix: "/admin", roles: ["admin", "super_admin"] },
  { prefix: "/agency", roles: ["agency", "agency_agent", "admin", "super_admin"] },
  { prefix: "/driver", roles: ["driver", "admin", "super_admin"] },
  { prefix: "/transporter", roles: ["transporter", "courier", "admin", "super_admin"] },
  { prefix: "/client", roles: ["client", "normal_client", "account_client", "merchant", "admin", "super_admin"] },
  // API sensibles : accès admin uniquement
  { prefix: "/api/admin", roles: ["admin", "super_admin"] },
  // Note : /api/agency/sectors, /api/orders/*/payment et /api/orders/*/assign-driver
  // sont protégés directement dans leurs route handlers (via requireRole), pas ici :
  // /api/orders/* contient aussi des routes publiques (suivi client par code) que le
  // matcher global ne doit pas bloquer.
]

function matchRoute(pathname: string) {
  // Le préfixe le plus long/spécifique gagne (ex: /api/admin avant un futur /api générique)
  return PROTECTED_ROUTES.filter((r) => pathname.startsWith(r.prefix)).sort(
    (a, b) => b.prefix.length - a.prefix.length
  )[0]
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const rule = matchRoute(pathname)
  if (!rule) return NextResponse.next()

  const token = request.cookies.get("access_token")?.value
  const isApi = pathname.startsWith("/api/")

  if (!token) {
    if (isApi) {
      return NextResponse.json(
        { success: false, error: { message: "Non authentifié", code: "UNAUTHORIZED" } },
        { status: 401 }
      )
    }
    const signinUrl = new URL("/auth/signin", request.url)
    signinUrl.searchParams.set("redirect", pathname)
    return NextResponse.redirect(signinUrl)
  }

  try {
    const { payload } = await jwtVerify(token, ACCESS_TOKEN_SECRET)
    const role = (payload.role as string) || (payload.user_type as string)

    if (!role || !rule.roles.includes(role)) {
      if (isApi) {
        return NextResponse.json(
          { success: false, error: { message: "Accès refusé", code: "FORBIDDEN" } },
          { status: 403 }
        )
      }
      const signinUrl = new URL("/auth/signin", request.url)
      signinUrl.searchParams.set("error", "forbidden")
      return NextResponse.redirect(signinUrl)
    }

    // Transmet l'identité vérifiée aux routes API via des headers internes
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set("x-user-id", String(payload.id ?? ""))
    requestHeaders.set("x-user-role", role)
    if (payload.agency_id) requestHeaders.set("x-user-agency-id", String(payload.agency_id))

    return NextResponse.next({ request: { headers: requestHeaders } })
  } catch {
    // Token invalide ou expiré
    if (isApi) {
      return NextResponse.json(
        { success: false, error: { message: "Session expirée", code: "TOKEN_EXPIRED" } },
        { status: 401 }
      )
    }
    const signinUrl = new URL("/auth/signin", request.url)
    signinUrl.searchParams.set("redirect", pathname)
    signinUrl.searchParams.set("error", "expired")
    return NextResponse.redirect(signinUrl)
  }
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/super-admin/:path*",
    "/agency/:path*",
    "/driver/:path*",
    "/transporter/:path*",
    "/client/:path*",
    "/api/admin/:path*",
  ],
}
