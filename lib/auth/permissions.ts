/**
 * Permissions par rôle – Tizla Delivery
 * 7 rôles : admin | agency | agency_agent | driver | courier | normal_client | account_client
 */

import { UserRole, ActionType, ResourceType, Permission } from '../types/roles'

// ──────────────────────────────────────────────────────────
// 1. ADMIN  →  Accès total à toutes les ressources
// ──────────────────────────────────────────────────────────
export const ADMIN_PERMISSIONS: Permission[] = [
  // Système
  { id: 'adm-1', resource: ResourceType.SYSTEM_CONFIG, action: ActionType.READ },
  { id: 'adm-2', resource: ResourceType.SYSTEM_CONFIG, action: ActionType.UPDATE },
  { id: 'adm-3', resource: ResourceType.AUDIT_LOG, action: ActionType.READ },
  { id: 'adm-4', resource: ResourceType.AUDIT_LOG, action: ActionType.LIST },
  { id: 'adm-5', resource: ResourceType.AUDIT_LOG, action: ActionType.EXPORT },
  // Agences
  { id: 'adm-6', resource: ResourceType.AGENCY, action: ActionType.CREATE },
  { id: 'adm-7', resource: ResourceType.AGENCY, action: ActionType.READ },
  { id: 'adm-8', resource: ResourceType.AGENCY, action: ActionType.UPDATE },
  { id: 'adm-9', resource: ResourceType.AGENCY, action: ActionType.DELETE },
  { id: 'adm-10', resource: ResourceType.AGENCY, action: ActionType.LIST },
  // Utilisateurs
  { id: 'adm-11', resource: ResourceType.USER, action: ActionType.CREATE },
  { id: 'adm-12', resource: ResourceType.USER, action: ActionType.READ },
  { id: 'adm-13', resource: ResourceType.USER, action: ActionType.UPDATE },
  { id: 'adm-14', resource: ResourceType.USER, action: ActionType.DELETE },
  { id: 'adm-15', resource: ResourceType.USER, action: ActionType.LIST },
  // Colis / Envois
  { id: 'adm-16', resource: ResourceType.PACKAGE, action: ActionType.CREATE },
  { id: 'adm-17', resource: ResourceType.PACKAGE, action: ActionType.READ },
  { id: 'adm-18', resource: ResourceType.PACKAGE, action: ActionType.UPDATE },
  { id: 'adm-19', resource: ResourceType.PACKAGE, action: ActionType.DELETE },
  { id: 'adm-20', resource: ResourceType.PACKAGE, action: ActionType.LIST },
  { id: 'adm-21', resource: ResourceType.PACKAGE, action: ActionType.SCAN },
  // Manifestes
  { id: 'adm-22', resource: ResourceType.MANIFEST, action: ActionType.CREATE },
  { id: 'adm-23', resource: ResourceType.MANIFEST, action: ActionType.READ },
  { id: 'adm-24', resource: ResourceType.MANIFEST, action: ActionType.UPDATE },
  { id: 'adm-25', resource: ResourceType.MANIFEST, action: ActionType.LIST },
  // Factures
  { id: 'adm-26', resource: ResourceType.INVOICE, action: ActionType.CREATE },
  { id: 'adm-27', resource: ResourceType.INVOICE, action: ActionType.READ },
  { id: 'adm-28', resource: ResourceType.INVOICE, action: ActionType.UPDATE },
  { id: 'adm-29', resource: ResourceType.INVOICE, action: ActionType.DELETE },
  { id: 'adm-30', resource: ResourceType.INVOICE, action: ActionType.LIST },
  { id: 'adm-31', resource: ResourceType.INVOICE, action: ActionType.VALIDATE },
  { id: 'adm-32', resource: ResourceType.INVOICE, action: ActionType.EXPORT },
  // Paiements
  { id: 'adm-33', resource: ResourceType.PAYMENT, action: ActionType.CREATE },
  { id: 'adm-34', resource: ResourceType.PAYMENT, action: ActionType.READ },
  { id: 'adm-35', resource: ResourceType.PAYMENT, action: ActionType.UPDATE },
  { id: 'adm-36', resource: ResourceType.PAYMENT, action: ActionType.LIST },
  { id: 'adm-37', resource: ResourceType.PAYMENT, action: ActionType.VALIDATE },
  // Clients
  { id: 'adm-38', resource: ResourceType.CLIENT, action: ActionType.CREATE },
  { id: 'adm-39', resource: ResourceType.CLIENT, action: ActionType.READ },
  { id: 'adm-40', resource: ResourceType.CLIENT, action: ActionType.UPDATE },
  { id: 'adm-41', resource: ResourceType.CLIENT, action: ActionType.DELETE },
  { id: 'adm-42', resource: ResourceType.CLIENT, action: ActionType.LIST },
  // Incidents
  { id: 'adm-43', resource: ResourceType.INCIDENT, action: ActionType.READ },
  { id: 'adm-44', resource: ResourceType.INCIDENT, action: ActionType.UPDATE },
  { id: 'adm-45', resource: ResourceType.INCIDENT, action: ActionType.LIST },
  // GPS
  { id: 'adm-46', resource: ResourceType.GPS_TRACKING, action: ActionType.READ },
  { id: 'adm-47', resource: ResourceType.GPS_TRACKING, action: ActionType.LIST },
  // Rapports
  { id: 'adm-48', resource: ResourceType.REPORT, action: ActionType.READ },
  { id: 'adm-49', resource: ResourceType.REPORT, action: ActionType.EXPORT },
  { id: 'adm-50', resource: ResourceType.STATISTICS, action: ActionType.READ },
  { id: 'adm-51', resource: ResourceType.STATISTICS, action: ActionType.EXPORT },
]

// ──────────────────────────────────────────────────────────
// 2. AGENCY  →  Entité logistique – accès agence globale
// ──────────────────────────────────────────────────────────
export const AGENCY_PERMISSIONS: Permission[] = [
  // Colis de l'agence
  { id: 'ag-1', resource: ResourceType.PACKAGE, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'ag-2', resource: ResourceType.PACKAGE, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-3', resource: ResourceType.PACKAGE, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'ag-4', resource: ResourceType.PACKAGE, action: ActionType.LIST, condition: 'own_agency' },
  { id: 'ag-5', resource: ResourceType.PACKAGE, action: ActionType.SCAN, condition: 'own_agency' },
  // Manifestes
  { id: 'ag-6', resource: ResourceType.MANIFEST, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'ag-7', resource: ResourceType.MANIFEST, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-8', resource: ResourceType.MANIFEST, action: ActionType.LIST, condition: 'own_agency' },
  // Factures
  { id: 'ag-9', resource: ResourceType.INVOICE, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'ag-10', resource: ResourceType.INVOICE, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-11', resource: ResourceType.INVOICE, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'ag-12', resource: ResourceType.INVOICE, action: ActionType.LIST, condition: 'own_agency' },
  { id: 'ag-13', resource: ResourceType.INVOICE, action: ActionType.VALIDATE, condition: 'own_agency' },
  { id: 'ag-14', resource: ResourceType.INVOICE, action: ActionType.EXPORT, condition: 'own_agency' },
  // Paiements
  { id: 'ag-15', resource: ResourceType.PAYMENT, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'ag-16', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-17', resource: ResourceType.PAYMENT, action: ActionType.LIST, condition: 'own_agency' },
  { id: 'ag-18', resource: ResourceType.PAYMENT, action: ActionType.VALIDATE, condition: 'own_agency' },
  // Utilisateurs (de son agence)
  { id: 'ag-19', resource: ResourceType.USER, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-20', resource: ResourceType.USER, action: ActionType.LIST, condition: 'own_agency' },
  // Clients
  { id: 'ag-21', resource: ResourceType.CLIENT, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'ag-22', resource: ResourceType.CLIENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-23', resource: ResourceType.CLIENT, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'ag-24', resource: ResourceType.CLIENT, action: ActionType.LIST, condition: 'own_agency' },
  // Incidents
  { id: 'ag-25', resource: ResourceType.INCIDENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-26', resource: ResourceType.INCIDENT, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'ag-27', resource: ResourceType.INCIDENT, action: ActionType.LIST, condition: 'own_agency' },
  // GPS (lecture livreurs propre agence)
  { id: 'ag-28', resource: ResourceType.GPS_TRACKING, action: ActionType.READ, condition: 'own_agency' },
  // Rapports agence
  { id: 'ag-29', resource: ResourceType.STATISTICS, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-30', resource: ResourceType.REPORT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'ag-31', resource: ResourceType.REPORT, action: ActionType.EXPORT, condition: 'own_agency' },
]

// ──────────────────────────────────────────────────────────
// 3. AGENCY_AGENT  →  Opérationnel – agence assignée uniquement
// ──────────────────────────────────────────────────────────
export const AGENCY_AGENT_PERMISSIONS: Permission[] = [
  // Colis
  { id: 'aa-1', resource: ResourceType.PACKAGE, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-2', resource: ResourceType.PACKAGE, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-3', resource: ResourceType.PACKAGE, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'aa-4', resource: ResourceType.PACKAGE, action: ActionType.LIST, condition: 'own_agency' },
  { id: 'aa-5', resource: ResourceType.PACKAGE, action: ActionType.SCAN, condition: 'own_agency' },
  // Manifestes
  { id: 'aa-6', resource: ResourceType.MANIFEST, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-7', resource: ResourceType.MANIFEST, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-8', resource: ResourceType.MANIFEST, action: ActionType.LIST, condition: 'own_agency' },
  // Factures
  { id: 'aa-9', resource: ResourceType.INVOICE, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-10', resource: ResourceType.INVOICE, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-11', resource: ResourceType.INVOICE, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'aa-12', resource: ResourceType.INVOICE, action: ActionType.LIST, condition: 'own_agency' },
  { id: 'aa-13', resource: ResourceType.INVOICE, action: ActionType.EXPORT, condition: 'own_agency' },
  // Paiements
  { id: 'aa-14', resource: ResourceType.PAYMENT, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-15', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-16', resource: ResourceType.PAYMENT, action: ActionType.LIST, condition: 'own_agency' },
  // Clients
  { id: 'aa-17', resource: ResourceType.CLIENT, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-18', resource: ResourceType.CLIENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-19', resource: ResourceType.CLIENT, action: ActionType.UPDATE, condition: 'own_agency' },
  { id: 'aa-20', resource: ResourceType.CLIENT, action: ActionType.LIST, condition: 'own_agency' },
  // Incidents
  { id: 'aa-21', resource: ResourceType.INCIDENT, action: ActionType.CREATE, condition: 'own_agency' },
  { id: 'aa-22', resource: ResourceType.INCIDENT, action: ActionType.READ, condition: 'own_agency' },
  { id: 'aa-23', resource: ResourceType.INCIDENT, action: ActionType.LIST, condition: 'own_agency' },
]

// ──────────────────────────────────────────────────────────
// 4. DRIVER (Livreur)  →  Missions assignées uniquement
// ──────────────────────────────────────────────────────────
export const DRIVER_PERMISSIONS: Permission[] = [
  // Colis assignés
  { id: 'd-1', resource: ResourceType.PACKAGE, action: ActionType.READ, condition: 'own_missions' },
  { id: 'd-2', resource: ResourceType.PACKAGE, action: ActionType.UPDATE, condition: 'own_missions' },
  { id: 'd-3', resource: ResourceType.PACKAGE, action: ActionType.LIST, condition: 'own_missions' },
  { id: 'd-4', resource: ResourceType.PACKAGE, action: ActionType.SCAN, condition: 'own_missions' },
  // Paiements à la livraison (COD)
  { id: 'd-5', resource: ResourceType.PAYMENT, action: ActionType.CREATE, condition: 'own_missions' },
  { id: 'd-6', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'own_missions' },
  // Incidents de ses missions
  { id: 'd-7', resource: ResourceType.INCIDENT, action: ActionType.CREATE, condition: 'own_missions' },
  { id: 'd-8', resource: ResourceType.INCIDENT, action: ActionType.READ, condition: 'own_missions' },
  // GPS (envoi position)
  { id: 'd-9', resource: ResourceType.GPS_TRACKING, action: ActionType.CREATE },
]

// ──────────────────────────────────────────────────────────
// 5. COURIER (Chauffeur Inter-Agences)  →  Trajets assignés uniquement
// ──────────────────────────────────────────────────────────
export const COURIER_PERMISSIONS: Permission[] = [
  // Manifestes / Routes assignés
  { id: 'c-1', resource: ResourceType.MANIFEST, action: ActionType.READ, condition: 'own_routes' },
  { id: 'c-2', resource: ResourceType.MANIFEST, action: ActionType.UPDATE, condition: 'own_routes' },
  { id: 'c-3', resource: ResourceType.MANIFEST, action: ActionType.LIST, condition: 'own_routes' },
  { id: 'c-4', resource: ResourceType.ROUTE, action: ActionType.READ, condition: 'own_routes' },
  { id: 'c-5', resource: ResourceType.ROUTE, action: ActionType.LIST, condition: 'own_routes' },
  // Colis de ses trajets
  { id: 'c-6', resource: ResourceType.PACKAGE, action: ActionType.READ, condition: 'own_routes' },
  { id: 'c-7', resource: ResourceType.PACKAGE, action: ActionType.UPDATE, condition: 'own_routes' },
  { id: 'c-8', resource: ResourceType.PACKAGE, action: ActionType.SCAN, condition: 'own_routes' },
  // GPS
  { id: 'c-9', resource: ResourceType.GPS_TRACKING, action: ActionType.CREATE },
  // Incidents de ses trajets
  { id: 'c-10', resource: ResourceType.INCIDENT, action: ActionType.CREATE, condition: 'own_routes' },
]

// ──────────────────────────────────────────────────────────
// 6. NORMAL_CLIENT  →  Ses propres envois uniquement
// ──────────────────────────────────────────────────────────
export const NORMAL_CLIENT_PERMISSIONS: Permission[] = [
  // Ses envois
  { id: 'nc-1', resource: ResourceType.SHIPMENT, action: ActionType.CREATE },
  { id: 'nc-2', resource: ResourceType.SHIPMENT, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'nc-3', resource: ResourceType.SHIPMENT, action: ActionType.LIST, condition: 'own_shipments' },
  // Suivi GPS (de son livreur)
  { id: 'nc-4', resource: ResourceType.GPS_TRACKING, action: ActionType.READ, condition: 'own_shipments' },
  // Ses factures
  { id: 'nc-5', resource: ResourceType.INVOICE, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'nc-6', resource: ResourceType.INVOICE, action: ActionType.LIST, condition: 'own_shipments' },
  { id: 'nc-7', resource: ResourceType.INVOICE, action: ActionType.EXPORT, condition: 'own_shipments' },
  // Ses paiements
  { id: 'nc-8', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'nc-9', resource: ResourceType.PAYMENT, action: ActionType.LIST, condition: 'own_shipments' },
]

// ──────────────────────────────────────────────────────────
// 7. ACCOUNT_CLIENT (B2B)  →  Envois multiples + facturation mensuelle
// ──────────────────────────────────────────────────────────
export const ACCOUNT_CLIENT_PERMISSIONS: Permission[] = [
  // Envois (multiple + modification avant ramassage)
  { id: 'ac-1', resource: ResourceType.SHIPMENT, action: ActionType.CREATE },
  { id: 'ac-2', resource: ResourceType.SHIPMENT, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'ac-3', resource: ResourceType.SHIPMENT, action: ActionType.UPDATE, condition: 'own_shipments' },
  { id: 'ac-4', resource: ResourceType.SHIPMENT, action: ActionType.DELETE, condition: 'own_shipments' },
  { id: 'ac-5', resource: ResourceType.SHIPMENT, action: ActionType.LIST, condition: 'own_shipments' },
  { id: 'ac-6', resource: ResourceType.SHIPMENT, action: ActionType.EXPORT, condition: 'own_shipments' },
  // Suivi GPS
  { id: 'ac-7', resource: ResourceType.GPS_TRACKING, action: ActionType.READ, condition: 'own_shipments' },
  // Factures mensuelles consolidées
  { id: 'ac-8', resource: ResourceType.INVOICE, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'ac-9', resource: ResourceType.INVOICE, action: ActionType.LIST, condition: 'own_shipments' },
  { id: 'ac-10', resource: ResourceType.INVOICE, action: ActionType.EXPORT, condition: 'own_shipments' },
  // Paiements
  { id: 'ac-11', resource: ResourceType.PAYMENT, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'ac-12', resource: ResourceType.PAYMENT, action: ActionType.LIST, condition: 'own_shipments' },
  // Rapports B2B
  { id: 'ac-13', resource: ResourceType.REPORT, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'ac-14', resource: ResourceType.STATISTICS, action: ActionType.READ, condition: 'own_shipments' },
  { id: 'ac-15', resource: ResourceType.STATISTICS, action: ActionType.EXPORT, condition: 'own_shipments' },
]

// ──────────────────────────────────────────────────────────
// Map des permissions par rôle
// ──────────────────────────────────────────────────────────
export const PERMISSIONS_BY_ROLE: Record<UserRole, Permission[]> = {
  [UserRole.ADMIN]: ADMIN_PERMISSIONS,
  [UserRole.AGENCY]: AGENCY_PERMISSIONS,
  [UserRole.AGENCY_AGENT]: AGENCY_AGENT_PERMISSIONS,
  [UserRole.DRIVER]: DRIVER_PERMISSIONS,
  [UserRole.COURIER]: COURIER_PERMISSIONS,
  [UserRole.NORMAL_CLIENT]: NORMAL_CLIENT_PERMISSIONS,
  [UserRole.ACCOUNT_CLIENT]: ACCOUNT_CLIENT_PERMISSIONS,
}

// ──────────────────────────────────────────────────────────
// Fonctions utilitaires
// ──────────────────────────────────────────────────────────

/** Vérifie si un rôle possède une permission donnée */
export function hasPermission(
  role: UserRole,
  resource: ResourceType,
  action: ActionType
): boolean {
  return PERMISSIONS_BY_ROLE[role]?.some(
    (p) => p.resource === resource && p.action === action
  ) ?? false
}

/** Retourne la permission trouvée avec ses conditions, ou null */
export function getPermission(
  role: UserRole,
  resource: ResourceType,
  action: ActionType
): Permission | null {
  return (
    PERMISSIONS_BY_ROLE[role]?.find(
      (p) => p.resource === resource && p.action === action
    ) ?? null
  )
}

/** Retourne toutes les permissions d'un rôle */
export function getPermissionsByRole(role: UserRole): Permission[] {
  return PERMISSIONS_BY_ROLE[role] ?? []
}
