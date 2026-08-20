/**
 * Configuration des permissions par rôle
 * Définit quelles actions chaque rôle peut effectuer sur quelles ressources
 */

import { UserRole, ActionType, ResourceType, Permission } from '../types/roles';

/**
 * Permissions pour SUPER_ADMIN
 * Accès complet à toutes les ressources
 */
export const SUPER_ADMIN_PERMISSIONS: Permission[] = [
  // Gestion Système
  { id: 'sa-1', resource: ResourceType.ADMIN, action: ActionType.CREATE },
  { id: 'sa-2', resource: ResourceType.ADMIN, action: ActionType.READ },
  { id: 'sa-3', resource: ResourceType.ADMIN, action: ActionType.UPDATE },
  { id: 'sa-4', resource: ResourceType.ADMIN, action: ActionType.DELETE },
  { id: 'sa-5', resource: ResourceType.ADMIN, action: ActionType.LIST },
  
  // Gestion Agences
  { id: 'sa-6', resource: ResourceType.AGENCY, action: ActionType.CREATE },
  { id: 'sa-7', resource: ResourceType.AGENCY, action: ActionType.READ },
  { id: 'sa-8', resource: ResourceType.AGENCY, action: ActionType.UPDATE },
  { id: 'sa-9', resource: ResourceType.AGENCY, action: ActionType.DELETE },
  { id: 'sa-10', resource: ResourceType.AGENCY, action: ActionType.LIST },
  
  // Gestion Utilisateurs
  { id: 'sa-11', resource: ResourceType.USER, action: ActionType.CREATE },
  { id: 'sa-12', resource: ResourceType.USER, action: ActionType.READ },
  { id: 'sa-13', resource: ResourceType.USER, action: ActionType.UPDATE },
  { id: 'sa-14', resource: ResourceType.USER, action: ActionType.DELETE },
  { id: 'sa-15', resource: ResourceType.USER, action: ActionType.LIST },
  
  // Configuration Système
  { id: 'sa-16', resource: ResourceType.SYSTEM_CONFIG, action: ActionType.READ },
  { id: 'sa-17', resource: ResourceType.SYSTEM_CONFIG, action: ActionType.UPDATE },
  
  // Audit
  { id: 'sa-18', resource: ResourceType.AUDIT_LOG, action: ActionType.READ },
  { id: 'sa-19', resource: ResourceType.AUDIT_LOG, action: ActionType.LIST },
  { id: 'sa-20', resource: ResourceType.AUDIT_LOG, action: ActionType.EXPORT },
  
  // Colis (tous)
  { id: 'sa-21', resource: ResourceType.PACKAGE, action: ActionType.READ },
  { id: 'sa-22', resource: ResourceType.PACKAGE, action: ActionType.LIST },
  
  // Factures (tous)
  { id: 'sa-23', resource: ResourceType.INVOICE, action: ActionType.READ },
  { id: 'sa-24', resource: ResourceType.INVOICE, action: ActionType.LIST },
  { id: 'sa-25', resource: ResourceType.INVOICE, action: ActionType.EXPORT },
  
  // Paiements (tous)
  { id: 'sa-26', resource: ResourceType.PAYMENT, action: ActionType.READ },
  { id: 'sa-27', resource: ResourceType.PAYMENT, action: ActionType.LIST },
  
  // Rapports et Statistiques
  { id: 'sa-28', resource: ResourceType.REPORT, action: ActionType.READ },
  { id: 'sa-29', resource: ResourceType.STATISTICS, action: ActionType.READ },
  { id: 'sa-30', resource: ResourceType.STATISTICS, action: ActionType.EXPORT },
];

/**
 * Permissions pour ADMIN
 * Accès régional/national
 */
export const ADMIN_PERMISSIONS: Permission[] = [
  // Gestion Agences (propre périmètre)
  { id: 'a-1', resource: ResourceType.AGENCY, action: ActionType.CREATE },
  { id: 'a-2', resource: ResourceType.AGENCY, action: ActionType.READ, condition: 'none' },
  { id: 'a-3', resource: ResourceType.AGENCY, action: ActionType.UPDATE, condition: 'none' },
  { id: 'a-4', resource: ResourceType.AGENCY, action: ActionType.LIST },
  
  // Gestion Utilisateurs
  { id: 'a-5', resource: ResourceType.USER, action: ActionType.CREATE, condition: 'none' },
  { id: 'a-6', resource: ResourceType.USER, action: ActionType.READ, condition: 'none' },
  { id: 'a-7', resource: ResourceType.USER, action: ActionType.UPDATE, condition: 'none' },
  { id: 'a-8', resource: ResourceType.USER, action: ActionType.DELETE, condition: 'none' },
  { id: 'a-9', resource: ResourceType.USER, action: ActionType.LIST },
  
  // Colis du périmètre
  { id: 'a-10', resource: ResourceType.PACKAGE, action: ActionType.READ, condition: 'own_agency' },
  { id: 'a-11', resource: ResourceType.PACKAGE, action: ActionType.LIST },
  
  // Factures du périmètre
  { id: 'a-12', resource: ResourceType.INVOICE, action: ActionType.READ, condition: 'own_agency' },
  { id: 'a-13', resource: ResourceType.INVOICE, action: ActionType.LIST },
  { id: 'a-14', resource: ResourceType.INVOICE, action: ActionType.VALIDATE },
  
  // Paiements du périmètre
  { id: 'a-15', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'a-16', resource: ResourceType.PAYMENT, action: ActionType.LIST },
  { id: 'a-17', resource: ResourceType.PAYMENT, action: ActionType.VALIDATE },
  
  // Incidents
  { id: 'a-18', resource: ResourceType.INCIDENT, action: ActionType.READ },
  { id: 'a-19', resource: ResourceType.INCIDENT, action: ActionType.LIST },
  { id: 'a-20', resource: ResourceType.INCIDENT, action: ActionType.UPDATE },
  
  // Rapports
  { id: 'a-21', resource: ResourceType.REPORT, action: ActionType.READ },
  { id: 'a-22', resource: ResourceType.STATISTICS, action: ActionType.READ },
  { id: 'a-23', resource: ResourceType.STATISTICS, action: ActionType.EXPORT },
];

/**
 * Permissions pour AGENCY_AGENT
 * Accès local à son agence
 */
export const AGENCY_AGENT_PERMISSIONS: Permission[] = [
  // Colis de l'agence
  { id: 'aa-1', resource: ResourceType.PACKAGE, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-2', resource: ResourceType.PACKAGE, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-3', resource: ResourceType.PACKAGE, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'aa-4', resource: ResourceType.PACKAGE, action: ActionType.LIST, condition: 'own_agency' },
  
  // Factures de l'agence
  { id: 'aa-5', resource: ResourceType.INVOICE, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-6', resource: ResourceType.INVOICE, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-7', resource: ResourceType.INVOICE, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'aa-8', resource: ResourceType.INVOICE, action: ActionType.LIST, condition: 'own_agency' },
  
  // Paiements de l'agence
  { id: 'aa-9', resource: ResourceType.PAYMENT, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-10', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-11', resource: ResourceType.PAYMENT, action: ActionType.LIST, condition: 'own_agency' },
  
  // Clients de l'agence
  { id: 'aa-12', resource: ResourceType.ACCOUNT_CLIENT, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-13', resource: ResourceType.ACCOUNT_CLIENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-14', resource: ResourceType.ACCOUNT_CLIENT, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'aa-15', resource: ResourceType.ACCOUNT_CLIENT, action: ActionType.LIST, condition: 'own_agency' },
  
  // Incidents de l'agence
  { id: 'aa-16', resource: ResourceType.INCIDENT, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-17', resource: ResourceType.INCIDENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-18', resource: ResourceType.INCIDENT, action: ActionType.LIST, condition: 'own_agency' },
];

/**
 * Permissions pour DRIVER (Livreur)
 * Accès à ses missions
 */
export const DRIVER_PERMISSIONS: Permission[] = [
  // Colis assignés
  { id: 'd-1', resource: ResourceType.PACKAGE, action: ActionType.READ, condition: 'own_missions' },
  { id: 'd-2', resource: ResourceType.PACKAGE, action: ActionType.UPDATE, condition: 'own_missions' },
  { id: 'd-3', resource: ResourceType.PACKAGE, action: ActionType.LIST, condition: 'own_missions' },
  
  // Paiements à la livraison
  { id: 'd-4', resource: ResourceType.PAYMENT, action: ActionType.CREATE, condition: 'own_missions' },
  { id: 'd-5', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'own_missions' },
  
  // Incidents de ses missions
  { id: 'd-6', resource: ResourceType.INCIDENT, action: ActionType.CREATE, condition: 'own_missions' },
  { id: 'd-7', resource: ResourceType.INCIDENT, action: ActionType.READ, condition: 'own_missions' },
];

/**
 * Permissions pour COURIER (Chauffeur)
 * Accès à ses trajets
 */
export const COURIER_PERMISSIONS: Permission[] = [
  // Routes assignées
  { id: 'c-1', resource: ResourceType.ROUTE, action: ActionType.READ, condition: 'none' },
  { id: 'c-2', resource: ResourceType.ROUTE, action: ActionType.UPDATE, condition: 'none' },
  { id: 'c-3', resource: ResourceType.ROUTE, action: ActionType.LIST },
  
  // Colis des trajets
  { id: 'c-4', resource: ResourceType.PACKAGE, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'c-5', resource: ResourceType.PACKAGE, action: ActionType.UPDATE, condition: 'own_shipments' },
];

/**
 * Permissions pour NORMAL_CLIENT
 * Accès à ses envois
 */
export const NORMAL_CLIENT_PERMISSIONS: Permission[] = [
  // Ses colis/envois
  { id: 'nc-1', resource: ResourceType.SHIPMENT, action: ActionType.CREATE },
  { id: 'nc-2', resource: ResourceType.SHIPMENT, action: ActionType.READ, condition: 'none' },
  { id: 'nc-3', resource: ResourceType.SHIPMENT, action: ActionType.LIST },
  
  // Ses factures
  { id: 'nc-4', resource: ResourceType.INVOICE, action: ActionType.READ, condition: 'none' },
  { id: 'nc-5', resource: ResourceType.INVOICE, action: ActionType.LIST },
  
  // Ses paiements
  { id: 'nc-6', resource: ResourceType.PAYMENT, action: ActionType.CREATE },
  { id: 'nc-7', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'none' },
];

/**
 * Permissions pour ACCOUNT_CLIENT
 * Accès avancé avec facturation mensuelle
 */
export const ACCOUNT_CLIENT_PERMISSIONS: Permission[] = [
  // Envois multiples
  { id: 'ac-1', resource: ResourceType.SHIPMENT, action: ActionType.CREATE },
  { id: 'ac-2', resource: ResourceType.SHIPMENT, action: ActionType.READ, condition: 'none' },
  { id: 'ac-3', resource: ResourceType.SHIPMENT, action: ActionType.UPDATE, condition: 'none' },
  { id: 'ac-4', resource: ResourceType.SHIPMENT, action: ActionType.LIST },
  
  // Factures mensuelles
  { id: 'ac-5', resource: ResourceType.INVOICE, action: ActionType.READ, condition: 'none' },
  { id: 'ac-6', resource: ResourceType.INVOICE, action: ActionType.LIST },
  { id: 'ac-7', resource: ResourceType.INVOICE, action: ActionType.EXPORT },
  
  // Paiements
  { id: 'ac-8', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'none' },
  { id: 'ac-9', resource: ResourceType.PAYMENT, action: ActionType.LIST },
  
  // Rapports
  { id: 'ac-10', resource: ResourceType.REPORT, action: ActionType.READ },
  { id: 'ac-11', resource: ResourceType.STATISTICS, action: ActionType.READ },
  { id: 'ac-12', resource: ResourceType.STATISTICS, action: ActionType.EXPORT },
];

/**
 * Map des permissions par rôle
 */
export const PERMISSIONS_BY_ROLE: Record<UserRole, Permission[]> = {
  [UserRole.SUPER_ADMIN]: SUPER_ADMIN_PERMISSIONS,
  [UserRole.ADMIN]: ADMIN_PERMISSIONS,
  [UserRole.AGENCY_AGENT]: AGENCY_AGENT_PERMISSIONS,
  [UserRole.DRIVER]: DRIVER_PERMISSIONS,
  [UserRole.COURIER]: COURIER_PERMISSIONS,
  [UserRole.NORMAL_CLIENT]: NORMAL_CLIENT_PERMISSIONS,
  [UserRole.ACCOUNT_CLIENT]: ACCOUNT_CLIENT_PERMISSIONS,
};

/**
 * Fonction utilitaire pour vérifier si un rôle a une permission
 */
export function hasPermission(
  role: UserRole,
  resource: ResourceType,
  action: ActionType
): boolean {
  const permissions = PERMISSIONS_BY_ROLE[role];
  return permissions.some(
    (p) => p.resource === resource && p.action === action
  );
}

/**
 * Fonction utilitaire pour vérifier une permission avec condition
 */
export function hasPermissionWithCondition(
  role: UserRole,
  resource: ResourceType,
  action: ActionType,
  condition?: string
): Permission | null {
  const permissions = PERMISSIONS_BY_ROLE[role];
  const permission = permissions.find(
    (p) => p.resource === resource && p.action === action
  );

  if (!permission) return null;
  if (!condition && !permission.condition) return permission;
  if (permission.condition === condition) return permission;

  return null;
}

/**
 * Fonction pour obtenir toutes les permissions d'un rôle
 */
export function getPermissionsByRole(role: UserRole): Permission[] {
  return PERMISSIONS_BY_ROLE[role] || [];
}
