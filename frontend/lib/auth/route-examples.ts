/**
 * Exemple d'implémentation d'une route protégée
 * Ce fichier montre comment utiliser les guards et middlewares
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  withAuth,
  withRole,
  withPermission,
  ApiResponse,
  getAuthContext,
} from '@service/auth/middleware';
import { UserRole, ActionType, ResourceType } from '@service/types/roles';
import { AccessControl } from '@service/auth/guards';

// ==================== EXEMPLE 1: Route authentifiée simple ====================
// GET /api/user/profile
export const GET = withAuth(async (request, context) => {
  try {
    const user = {
      id: context.userId,
      email: context.email,
      role: context.role,
    };

    return NextResponse.json(ApiResponse.success(user));
  } catch (error) {
    return ApiResponse.internalError();
  }
});

// ==================== EXEMPLE 2: Route avec rôles spécifiques ====================
// GET /api/admin/dashboard
export const GET_ADMIN = withRole(
  [UserRole.SUPER_ADMIN, UserRole.ADMIN],
  async (request, context) => {
    try {
      const dashboard = {
        message: `Bienvenue Admin ${context.email}`,
        role: context.role,
        agencyId: context.agencyId,
      };

      return NextResponse.json(ApiResponse.success(dashboard));
    } catch (error) {
      return ApiResponse.internalError();
    }
  }
);

// ==================== EXEMPLE 3: Route avec permissions ====================
// POST /api/agency/invoices
export const POST_INVOICES = withPermission(
  ResourceType.INVOICE,
  ActionType.CREATE,
  async (request, context) => {
    try {
      const body = await request.json();

      // Vérifier que l'agent appartient à l'agence
      if (
        context.agencyId !== body.agencyId &&
        !AccessControl.hasRole(context, [UserRole.SUPER_ADMIN, UserRole.ADMIN])
      ) {
        return ApiResponse.forbidden('Access denied to this agency');
      }

      // Créer la facture
      const invoice = {
        id: `INV-${Date.now()}`,
        agencyId: body.agencyId,
        amount: body.amount,
        status: 'pending',
        createdBy: context.userId,
        createdAt: new Date(),
      };

      return NextResponse.json(ApiResponse.success(invoice), { status: 201 });
    } catch (error) {
      return ApiResponse.badRequest('Invalid request body');
    }
  }
);

// ==================== EXEMPLE 4: Vérifications manuelles ====================
// GET /api/packages/:id
export async function GET_PACKAGE(request: NextRequest) {
  const context = await getAuthContext(request);

  // Vérifier l'authentification
  if (!context) {
    return ApiResponse.unauthorized();
  }

  try {
    const packageId = request.nextUrl.pathname.split('/').pop();

    // Récupérer le package
    // const pkg = await db.package.findUnique({ where: { id: packageId } });
    // if (!pkg) return ApiResponse.notFound();

    // Vérifier les permissions selon le rôle
    switch (context.role) {
      case UserRole.SUPER_ADMIN:
      case UserRole.ADMIN:
        // Admins peuvent voir tous les packages
        break;

      case UserRole.AGENCY_AGENT:
        // Les agents ne peuvent voir que les packages de leur agence
        // if (pkg.agencyId !== context.agencyId) {
        //   return ApiResponse.forbidden();
        // }
        break;

      case UserRole.DRIVER:
        // Les livreurs ne peuvent voir que leurs missions
        // if (pkg.driverId !== context.userId) {
        //   return ApiResponse.forbidden();
        // }
        break;

      case UserRole.NORMAL_CLIENT:
      case UserRole.ACCOUNT_CLIENT:
        // Les clients ne peuvent voir que leurs packages
        // if (pkg.clientId !== context.userId) {
        //   return ApiResponse.forbidden();
        // }
        break;

      default:
        return ApiResponse.forbidden();
    }

    // Retourner le package
    const pkg = {
      id: packageId,
      trackingNumber: 'PKG-2024-001',
      status: 'in_transit',
    };

    return NextResponse.json(ApiResponse.success(pkg));
  } catch (error) {
    return ApiResponse.internalError();
  }
}

// ==================== EXEMPLE 5: Action avec audit log ====================
import { AuditLogger } from '@service/auth/middleware';

// DELETE /api/admin/users/:id
export async function DELETE_USER(request: NextRequest) {
  const context = await getAuthContext(request);

  if (!context) {
    return ApiResponse.unauthorized();
  }

  if (!AccessControl.hasRole(context, [UserRole.SUPER_ADMIN, UserRole.ADMIN])) {
    await AuditLogger.logPermissionDenied(
      context.userId,
      'USER',
      'DELETE'
    );
    return ApiResponse.forbidden();
  }

  try {
    const userId = request.nextUrl.pathname.split('/').pop();

    // Supprimer l'utilisateur
    // await db.user.delete({ where: { id: userId } });

    // Logger l'action
    await AuditLogger.log(
      context.userId,
      'DELETE',
      'USER',
      { deletedUserId: userId }
    );

    return NextResponse.json(ApiResponse.success({ message: 'User deleted' }));
  } catch (error) {
    await AuditLogger.log(
      context.userId,
      'DELETE',
      'USER',
      { error: error instanceof Error ? error.message : 'Unknown error' },
      'failed'
    );
    return ApiResponse.internalError();
  }
}

// ==================== EXEMPLE 6: Middleware personnalisé ====================
/**
 * Middleware pour vérifier que l'agent accède uniquement à son agence
 */
export async function withAgencyOwnership(
  handler: (request: NextRequest, context: any, agencyId: string) => Promise<NextResponse>
) {
  return async (request: NextRequest) => {
    const context = await getAuthContext(request);

    if (!context) {
      return ApiResponse.unauthorized();
    }

    // Récupérer l'agencyId du paramètre
    const agencyId = request.nextUrl.searchParams.get('agencyId') ||
      request.nextUrl.pathname.split('/')[2];

    if (!agencyId) {
      return ApiResponse.badRequest('Missing agencyId');
    }

    // Vérifier l'accès
    if (!AccessControl.canAccessAgency(context, agencyId)) {
      return ApiResponse.forbidden();
    }

    return handler(request, context, agencyId);
  };
}

// Utilisation du middleware personnalisé:
// export const GET_AGENCY_DATA = withAgencyOwnership(async (request, context, agencyId) => {
//   const data = { agencyId, ...someData };
//   return NextResponse.json(ApiResponse.success(data));
// });
