/**
 * Guards et middlewares pour l'authentification et l'autorisation
 */

import { UserRole, ActionType, ResourceType, AuthContext } from '../types/roles';
import { hasPermission, hasPermissionWithCondition } from './permissions';

/**
 * Classe pour gérer les vérifications de droits d'accès
 */
export class AccessControl {
  /**
   * Vérifie si l'utilisateur est authentifié
   */
  static isAuthenticated(context: AuthContext): boolean {
    return context.isAuthenticated && !!context.userId;
  }

  /**
   * Vérifie si l'utilisateur a un rôle spécifique
   */
  static hasRole(context: AuthContext, role: UserRole | UserRole[]): boolean {
    if (!this.isAuthenticated(context)) return false;

    const roles = Array.isArray(role) ? role : [role];
    return roles.includes(context.role);
  }

  /**
   * Vérifie si l'utilisateur a une permission spécifique
   */
  static hasPermission(
    context: AuthContext,
    resource: ResourceType,
    action: ActionType
  ): boolean {
    if (!this.isAuthenticated(context)) return false;

    return hasPermission(context.role, resource, action);
  }

  /**
   * Vérifie si l'utilisateur a une permission avec condition
   */
  static hasPermissionWithCondition(
    context: AuthContext,
    resource: ResourceType,
    action: ActionType,
    agencyId?: string
  ): boolean {
    if (!this.isAuthenticated(context)) return false;

    const permission = hasPermissionWithCondition(
      context.role,
      resource,
      action,
      agencyId ? 'own_agency' : undefined
    );

    if (!permission) return false;

    // Vérifier la condition
    if (permission.condition === 'own_agency' && agencyId) {
      return context.agencyId === agencyId;
    }

    return true;
  }

  /**
   * Vérifie si l'utilisateur est de l'agence spécifiée (pour conditions)
   */
  static belongsToAgency(context: AuthContext, agencyId: string): boolean {
    if (!this.isAuthenticated(context)) return false;
    return context.agencyId === agencyId;
  }

  /**
   * Vérifie si l'utilisateur appartient à l'agence ou est Admin/Super Admin
   */
  static canAccessAgency(context: AuthContext, agencyId: string): boolean {
    if (!this.isAuthenticated(context)) return false;

    // Super Admin et Admin peuvent accéder à toutes les agences
    if ([UserRole.SUPER_ADMIN, UserRole.ADMIN].includes(context.role)) {
      return true;
    }

    // Les autres doivent appartenir à l'agence
    return context.agencyId === agencyId;
  }

  /**
   * Vérifie si l'utilisateur est le propriétaire ou un administrateur
   */
  static isOwnerOrAdmin(
    context: AuthContext,
    ownerId: string,
    agencyId?: string
  ): boolean {
    if (!this.isAuthenticated(context)) return false;

    // Super Admin et Admin peuvent tout accéder
    if ([UserRole.SUPER_ADMIN, UserRole.ADMIN].includes(context.role)) {
      return true;
    }

    // Vérifier si c'est le propriétaire
    if (context.userId === ownerId) return true;

    // Vérifier si c'est de la même agence
    if (agencyId && context.agencyId === agencyId) {
      return [UserRole.AGENCY_AGENT].includes(context.role);
    }

    return false;
  }

  /**
   * Obtient les rôles qui peuvent effectuer une action
   */
  static getRolesWithPermission(
    resource: ResourceType,
    action: ActionType
  ): UserRole[] {
    const allowedRoles: UserRole[] = [];

    Object.values(UserRole).forEach((role) => {
      if (hasPermission(role as UserRole, resource, action)) {
        allowedRoles.push(role as UserRole);
      }
    });

    return allowedRoles;
  }
}

/**
 * Classe pour les erreurs d'accès
 */
export class AccessDeniedError extends Error {
  constructor(message: string = 'Access Denied') {
    super(message);
    this.name = 'AccessDeniedError';
  }
}

/**
 * Classe pour les erreurs d'authentification
 */
export class UnauthenticatedError extends Error {
  constructor(message: string = 'Unauthenticated') {
    super(message);
    this.name = 'UnauthenticatedError';
  }
}

/**
 * Décorateur pour les routes protégées (TypeScript)
 */
export function RequireRole(...roles: UserRole[]) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = function (context: AuthContext, ...args: any[]) {
      if (!AccessControl.hasRole(context, roles)) {
        throw new AccessDeniedError(
          `Rôle requis: ${roles.join(', ')}`
        );
      }
      return originalMethod.apply(this, [context, ...args]);
    };

    return descriptor;
  };
}

/**
 * Décorateur pour les actions protégées
 */
export function RequirePermission(
  resource: ResourceType,
  action: ActionType
) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = function (context: AuthContext, ...args: any[]) {
      if (!AccessControl.hasPermission(context, resource, action)) {
        throw new AccessDeniedError(
          `Permission requise: ${action} sur ${resource}`
        );
      }
      return originalMethod.apply(this, [context, ...args]);
    };

    return descriptor;
  };
}

/**
 * Utilitaires pour les contrôles courants
 */
export const RoleGuards = {
  /**
   * Vérifier si c'est un Super Admin
   */
  isSuperAdmin: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, UserRole.SUPER_ADMIN),

  /**
   * Vérifier si c'est un Admin (Super Admin inclus)
   */
  isAdmin: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, [UserRole.SUPER_ADMIN, UserRole.ADMIN]),

  /**
   * Vérifier si c'est un agent d'agence
   */
  isAgencyAgent: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, UserRole.AGENCY_AGENT),

  /**
   * Vérifier si c'est un livreur
   */
  isDriver: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, UserRole.DRIVER),

  /**
   * Vérifier si c'est un chauffeur
   */
  isCourier: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, UserRole.COURIER),

  /**
   * Vérifier si c'est un client normal
   */
  isNormalClient: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, UserRole.NORMAL_CLIENT),

  /**
   * Vérifier si c'est un client en compte
   */
  isAccountClient: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, UserRole.ACCOUNT_CLIENT),

  /**
   * Vérifier si c'est un client (normal ou en compte)
   */
  isClient: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, [
      UserRole.NORMAL_CLIENT,
      UserRole.ACCOUNT_CLIENT,
    ]),

  /**
   * Vérifier si c'est un utilisateur interne (non client)
   */
  isInternal: (context: AuthContext): boolean =>
    AccessControl.hasRole(context, [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.AGENCY_AGENT,
      UserRole.DRIVER,
      UserRole.COURIER,
    ]),
};

/**
 * Classe pour les contrôles de niveau route
 */
export class RouteGuard {
  /**
   * Garde pour une route publique
   */
  static public(context: AuthContext): boolean {
    return true;
  }

  /**
   * Garde pour une route authentifiée
   */
  static authenticated(context: AuthContext): boolean {
    return AccessControl.isAuthenticated(context);
  }

  /**
   * Garde pour une route avec rôles spécifiques
   */
  static withRoles(context: AuthContext, roles: UserRole[]): boolean {
    return AccessControl.hasRole(context, roles);
  }

  /**
   * Garde pour une route avec permissions
   */
  static withPermission(
    context: AuthContext,
    resource: ResourceType,
    action: ActionType
  ): boolean {
    return AccessControl.hasPermission(context, resource, action);
  }
}
