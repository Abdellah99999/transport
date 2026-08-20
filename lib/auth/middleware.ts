/**
 * Middleware d'authentification Next.js – Tizla Delivery
 */

import { NextRequest, NextResponse } from 'next/server'
import { AuthContext, UserRole } from '@/lib/types/roles'
import { AccessControl, AccessDeniedError, UnauthenticatedError } from './guards'
import { ActionType, ResourceType } from '@/lib/types/roles'

// ──────────────────────────────────────────────────────────
// Extraction et vérification du token
// ──────────────────────────────────────────────────────────

function extractToken(request: NextRequest): string | null {
  const auth = request.headers.get('authorization')
  if (!auth) return null
  const [type, token] = auth.split(' ')
  if (type.toLowerCase() !== 'bearer' || !token) return null
  return token
}

/**
 * Vérifie le token JWT et retourne le contexte utilisateur.
 * En production, utiliser `jose` ou `jsonwebtoken` :
 *   import { jwtVerify } from 'jose'
 *   const { payload } = await jwtVerify(token, secret)
 */
async function verifyToken(token: string): Promise<AuthContext | null> {
  try {
    // TODO: Remplacer par la vraie vérification JWT
    // const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET))
    // return payload as AuthContext

    // Simulation pour le développement :
    void token
    return null
  } catch {
    return null
  }
}

export async function getAuthContext(request: NextRequest): Promise<AuthContext | null> {
  const token = extractToken(request)
  if (!token) return null
  return verifyToken(token)
}

// ──────────────────────────────────────────────────────────
// Wrappers de protection
// ──────────────────────────────────────────────────────────

type Handler = (req: NextRequest, ctx: AuthContext) => Promise<NextResponse>

/** Protège une route : authentification requise */
export function withAuth(handler: Handler) {
  return async (request: NextRequest) => {
    const context = await getAuthContext(request)
    if (!context) return ApiResponse.unauthorized()

    try {
      return await handler(request, context)
    } catch (err) {
      if (err instanceof AccessDeniedError) return ApiResponse.forbidden(err.message)
      if (err instanceof UnauthenticatedError) return ApiResponse.unauthorized(err.message)
      throw err
    }
  }
}

/** Protège une route : rôle(s) requis */
export function withRole(roles: UserRole | UserRole[], handler: Handler) {
  return withAuth(async (request, context) => {
    if (!AccessControl.hasRole(context, roles)) {
      throw new AccessDeniedError(`Accès refusé pour le rôle : ${context.role}`)
    }
    return handler(request, context)
  })
}

/** Protège une route : permission requise */
export function withPermission(
  resource: ResourceType,
  action: ActionType,
  handler: Handler
) {
  return withAuth(async (request, context) => {
    if (!AccessControl.hasPermission(context, resource, action)) {
      throw new AccessDeniedError(`Permission refusée : ${action} sur ${resource}`)
    }
    return handler(request, context)
  })
}

/** Protège une route : accès agence scopé */
export function withAgencyAccess(
  handler: (req: NextRequest, ctx: AuthContext, agencyId: string) => Promise<NextResponse>
) {
  return withAuth(async (request, context) => {
    // Cherche agencyId dans query params, path segments, ou depuis le contexte
    const agencyId =
      request.nextUrl.searchParams.get('agencyId') ||
      context.agencyId

    if (!agencyId) return ApiResponse.badRequest('agencyId manquant')

    if (!AccessControl.belongsToAgency(context, agencyId)) {
      throw new AccessDeniedError('Accès refusé à cette agence')
    }

    return handler(request, context, agencyId)
  })
}

// ──────────────────────────────────────────────────────────
// Réponses API standardisées
// ──────────────────────────────────────────────────────────
export class ApiResponse {
  static success<T>(data: T, message?: string) {
    return NextResponse.json({ success: true, data, message })
  }

  static error(message: string, code = 'ERROR', status = 400) {
    return NextResponse.json({ success: false, error: { message, code } }, { status })
  }

  static unauthorized(message = 'Non authentifié') {
    return NextResponse.json(
      { success: false, error: { message, code: 'UNAUTHORIZED' } },
      { status: 401 }
    )
  }

  static forbidden(message = 'Accès refusé') {
    return NextResponse.json(
      { success: false, error: { message, code: 'FORBIDDEN' } },
      { status: 403 }
    )
  }

  static notFound(message = 'Ressource introuvable') {
    return NextResponse.json(
      { success: false, error: { message, code: 'NOT_FOUND' } },
      { status: 404 }
    )
  }

  static badRequest(message = 'Requête invalide') {
    return NextResponse.json(
      { success: false, error: { message, code: 'BAD_REQUEST' } },
      { status: 400 }
    )
  }

  static internalError(message = 'Erreur serveur interne') {
    return NextResponse.json(
      { success: false, error: { message, code: 'INTERNAL_ERROR' } },
      { status: 500 }
    )
  }
}

// ──────────────────────────────────────────────────────────
// Logger d'audit
// ──────────────────────────────────────────────────────────
export class AuditLogger {
  static async log(
    userId: string,
    action: string,
    resource: string,
    details?: Record<string, unknown>,
    status: 'success' | 'failed' = 'success'
  ) {
    const entry = {
      userId,
      action,
      resource,
      details,
      status,
      timestamp: new Date().toISOString(),
    }
    // TODO: Persister dans audit_logs (DB)
    console.info('[AUDIT]', JSON.stringify(entry))
  }

  static async logAccess(userId: string, endpoint: string, method: string) {
    await this.log(userId, `${method} ${endpoint}`, 'ENDPOINT')
  }

  static async logDenied(userId: string, resource: string, action: string) {
    await this.log(userId, `DENIED_${action}`, resource, {}, 'failed')
  }
}
