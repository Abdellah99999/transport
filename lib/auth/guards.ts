/**
 * Guards d'authentification et d'autorisation – Tizla Delivery
 */

import { UserRole, ActionType, ResourceType, AuthContext } from '@/lib/types/roles'
import { hasPermission, getPermission } from './permissions'

// ──────────────────────────────────────────────────────────
// Erreurs personnalisées
// ──────────────────────────────────────────────────────────
export class AccessDeniedError extends Error {
  constructor(message = 'Accès refusé') {
    super(message)
    this.name = 'AccessDeniedError'
  }
}

export class UnauthenticatedError extends Error {
  constructor(message = 'Non authentifié') {
    super(message)
    this.name = 'UnauthenticatedError'
  }
}

// ──────────────────────────────────────────────────────────
// Classe principale AccessControl
// ──────────────────────────────────────────────────────────
export class AccessControl {
  /** Vérifie si le contexte est authentifié */
  static isAuthenticated(context: AuthContext): boolean {
    return context.isAuthenticated && !!context.userId
  }

  /** Vérifie si l'utilisateur a un (ou plusieurs) rôle(s) */
  static hasRole(context: AuthContext, role: UserRole | UserRole[]): boolean {
    if (!this.isAuthenticated(context)) return false
    const roles = Array.isArray(role) ? role : [role]
    return roles.includes(context.role)
  }

  /** Vérifie si l'utilisateur est Admin (accès total) */
  static isAdmin(context: AuthContext): boolean {
    return this.hasRole(context, UserRole.ADMIN)
  }

  /** Vérifie si l'utilisateur a une permission (sans condition) */
  static hasPermission(
    context: AuthContext,
    resource: ResourceType,
    action: ActionType
  ): boolean {
    if (!this.isAuthenticated(context)) return false
    // L'admin a tout
    if (this.isAdmin(context)) return true
    return hasPermission(context.role, resource, action)
  }

  /**
   * Vérifie une permission avec vérification de la condition :
   * - own_agency    → agencyId doit correspondre
   * - own_missions  → utilisé côté handler (driver_id)
   * - own_shipments → utilisé côté handler (client_id)
   * - own_routes    → utilisé côté handler (courier_id)
   */
  static hasPermissionScoped(
    context: AuthContext,
    resource: ResourceType,
    action: ActionType,
    scopeId?: string
  ): boolean {
    if (!this.isAuthenticated(context)) return false
    if (this.isAdmin(context)) return true

    const perm = getPermission(context.role, resource, action)
    if (!perm) return false

    if (!perm.condition) return true

    switch (perm.condition) {
      case 'own_agency':
        return !!scopeId && context.agencyId === scopeId
      case 'own_missions':
      case 'own_shipments':
      case 'own_routes':
        // La vérification réelle se fait dans le handler métier
        return true
      default:
        return false
    }
  }

  /** Vérifie si l'utilisateur appartient à une agence */
  static belongsToAgency(context: AuthContext, agencyId: string): boolean {
    if (!this.isAuthenticated(context)) return false
    if (this.isAdmin(context)) return true
    return context.agencyId === agencyId
  }

  /** Vérifie si l'utilisateur est le propriétaire d'une ressource ou admin */
  static isOwnerOrAdmin(context: AuthContext, ownerId: string, agencyId?: string): boolean {
    if (!this.isAuthenticated(context)) return false
    if (this.isAdmin(context)) return true
    if (context.userId === ownerId) return true
    if (agencyId && context.agencyId === agencyId) {
      return [UserRole.AGENCY, UserRole.AGENCY_AGENT].includes(context.role)
    }
    return false
  }
}

// ──────────────────────────────────────────────────────────
// Guards rapides (raccourcis verbaux)
// ──────────────────────────────────────────────────────────
export const RoleGuards = {
  isAdmin: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, UserRole.ADMIN),

  isAgency: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, UserRole.AGENCY),

  isAgencyAgent: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, UserRole.AGENCY_AGENT),

  isDriver: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, UserRole.DRIVER),

  isCourier: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, UserRole.COURIER),

  isNormalClient: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, UserRole.NORMAL_CLIENT),

  isAccountClient: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, UserRole.ACCOUNT_CLIENT),

  isClient: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, [UserRole.NORMAL_CLIENT, UserRole.ACCOUNT_CLIENT]),

  /** Tout utilisateur interne (non client) */
  isInternal: (ctx: AuthContext) =>
    AccessControl.hasRole(ctx, [
      UserRole.ADMIN,
      UserRole.AGENCY,
      UserRole.AGENCY_AGENT,
      UserRole.DRIVER,
      UserRole.COURIER,
    ]),

  /** Peut gérer l'agence (admin ou membre de l'agence) */
  canManageAgency: (ctx: AuthContext, agencyId: string) =>
    AccessControl.belongsToAgency(ctx, agencyId),
}

// ──────────────────────────────────────────────────────────
// Décorateurs TypeScript
// ──────────────────────────────────────────────────────────
export function RequireRole(...roles: UserRole[]) {
  return function (_: any, __: string, descriptor: PropertyDescriptor) {
    const original = descriptor.value
    descriptor.value = function (context: AuthContext, ...args: any[]) {
      if (!AccessControl.hasRole(context, roles)) {
        throw new AccessDeniedError(`Rôle requis : ${roles.join(', ')}`)
      }
      return original.apply(this, [context, ...args])
    }
    return descriptor
  }
}

export function RequirePermission(resource: ResourceType, action: ActionType) {
  return function (_: any, __: string, descriptor: PropertyDescriptor) {
    const original = descriptor.value
    descriptor.value = function (context: AuthContext, ...args: any[]) {
      if (!AccessControl.hasPermission(context, resource, action)) {
        throw new AccessDeniedError(`Permission refusée : ${action} sur ${resource}`)
      }
      return original.apply(this, [context, ...args])
    }
    return descriptor
  }
}
