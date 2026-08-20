/**
 * Middleware d'authentification pour Next.js
 */

import { NextRequest, NextResponse } from 'next/server';
import { AuthContext, User, UserRole } from '../types/roles';
import { AccessControl, AccessDeniedError, UnauthenticatedError } from './guards';
import { ActionType, ResourceType } from '../types/roles';

/**
 * Récupère le contexte d'authentification depuis la requête
 */
export async function getAuthContext(request: NextRequest): Promise<AuthContext | null> {
  try {
    const token = extractToken(request);

    if (!token) {
      return null;
    }

    // Décoder et valider le token JWT
    const user = await verifyToken(token);

    if (!user) {
      return null;
    }

    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      agencyId: user.agencyId,
      adminId: user.adminId,
      permissions: user.permissions || [],
      isAuthenticated: true,
    };
  } catch (error) {
    console.error('Error getting auth context:', error);
    return null;
  }
}

/**
 * Extrait le token JWT de la requête
 */
function extractToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');

  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Vérifie et décode le token JWT
 * @note À adapter avec votre implémentation JWT (jsonwebtoken)
 */
async function verifyToken(token: string): Promise<User | null> {
  try {
    // TODO: Implémenter la vérification JWT
    // Utiliser 'jsonwebtoken' ou 'jose' pour vérifier le token
    // Exemple:
    // const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // return decoded as User;

    // Pour l'instant, retourner null
    return null;
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

/**
 * Middleware pour vérifier l'authentification
 */
export function withAuth(handler: (request: NextRequest, context: AuthContext) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const context = await getAuthContext(request);

    if (!context) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AccessDeniedError) {
        return NextResponse.json(
          { error: error.message },
          { status: 403 }
        );
      }

      if (error instanceof UnauthenticatedError) {
        return NextResponse.json(
          { error: error.message },
          { status: 401 }
        );
      }

      throw error;
    }
  };
}

/**
 * Middleware pour vérifier un rôle spécifique
 */
export function withRole(
  roles: UserRole | UserRole[],
  handler: (request: NextRequest, context: AuthContext) => Promise<NextResponse>
) {
  return withAuth(async (request, context) => {
    if (!AccessControl.hasRole(context, roles)) {
      throw new AccessDeniedError(`Access denied for role: ${context.role}`);
    }

    return handler(request, context);
  });
}

/**
 * Middleware pour vérifier une permission spécifique
 */
export function withPermission(
  resource: ResourceType,
  action: ActionType,
  handler: (request: NextRequest, context: AuthContext) => Promise<NextResponse>
) {
  return withAuth(async (request, context) => {
    if (!AccessControl.hasPermission(context, resource, action)) {
      throw new AccessDeniedError(
        `Permission denied: ${action} on ${resource}`
      );
    }

    return handler(request, context);
  });
}

/**
 * Middleware pour vérifier l'accès à une agence
 */
export function withAgencyAccess(
  handler: (
    request: NextRequest,
    context: AuthContext,
    agencyId: string
  ) => Promise<NextResponse>
) {
  return withAuth(async (request, context) => {
    const agencyId = request.nextUrl.searchParams.get('agencyId') ||
      request.nextUrl.pathname.split('/').find(part => part.startsWith('agency'));

    if (!agencyId) {
      return NextResponse.json(
        { error: 'Missing agencyId' },
        { status: 400 }
      );
    }

    if (!AccessControl.canAccessAgency(context, agencyId)) {
      throw new AccessDeniedError('Access denied to this agency');
    }

    return handler(request, context, agencyId);
  });
}

/**
 * Classe pour les réponses d'erreur standardisées
 */
export class ApiResponse {
  static success<T>(data: T, message?: string) {
    return {
      success: true,
      data,
      message,
    };
  }

  static error(message: string, code?: string) {
    return {
      success: false,
      error: {
        message,
        code,
      },
    };
  }

  static unauthorized(message?: string) {
    return NextResponse.json(
      this.error(message || 'Unauthorized', 'UNAUTHORIZED'),
      { status: 401 }
    );
  }

  static forbidden(message?: string) {
    return NextResponse.json(
      this.error(message || 'Forbidden', 'FORBIDDEN'),
      { status: 403 }
    );
  }

  static notFound(message?: string) {
    return NextResponse.json(
      this.error(message || 'Not found', 'NOT_FOUND'),
      { status: 404 }
    );
  }

  static badRequest(message?: string) {
    return NextResponse.json(
      this.error(message || 'Bad request', 'BAD_REQUEST'),
      { status: 400 }
    );
  }

  static internalError(message?: string) {
    return NextResponse.json(
      this.error(message || 'Internal server error', 'INTERNAL_ERROR'),
      { status: 500 }
    );
  }
}

/**
 * Logger pour les audits
 */
export class AuditLogger {
  static async log(
    userId: string,
    action: string,
    resource: string,
    details?: Record<string, any>,
    status: 'success' | 'failed' = 'success'
  ) {
    try {
      const auditEntry = {
        userId,
        action,
        resource,
        details,
        status,
        timestamp: new Date(),
        ipAddress: process.env.REQUEST_IP,
        userAgent: process.env.REQUEST_USER_AGENT,
      };

      // TODO: Sauvegarder dans la base de données
      console.log('[AUDIT]', auditEntry);
    } catch (error) {
      console.error('Audit logging failed:', error);
    }
  }

  static async logAccess(userId: string, endpoint: string, method: string) {
    await this.log(userId, method, `ENDPOINT: ${endpoint}`);
  }

  static async logPermissionDenied(userId: string, resource: string, action: string) {
    await this.log(userId, `PERMISSION_DENIED_${action}`, resource, {}, 'failed');
  }
}
