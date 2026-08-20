/**
 * Configuration des routes par role – Tizla Delivery
 * 7 roles : admin | agency | agency_agent | driver | courier | normal_client | account_client
 */

import { UserRole } from '@/lib/types/roles'

export interface RouteConfig {
  path: string
  methods: string[]
  roles: UserRole[]
  requiresAgency?: boolean
  description: string
}

const ALL_ROLES = Object.values(UserRole)

export const ROUTE_CONFIG: RouteConfig[] = [
  // ============================================================
  // AUTH (public)
  // ============================================================
  {
    path: '/api/auth/login',
    methods: ['POST'],
    roles: [],
    description: 'Connexion utilisateur',
  },
  {
    path: '/api/auth/logout',
    methods: ['POST'],
    roles: ALL_ROLES,
    description: 'Deconnexion',
  },
  {
    path: '/api/auth/refresh',
    methods: ['POST'],
    roles: ALL_ROLES,
    description: 'Renouvellement du token JWT',
  },
  {
    path: '/api/tracking/:code',
    methods: ['GET'],
    roles: [],
    description: "Suivi public d'un colis par code",
  },

  // ============================================================
  // ADMIN
  // ============================================================
  {
    path: '/api/admin/dashboard',
    methods: ['GET'],
    roles: [UserRole.ADMIN],
    description: 'Dashboard Admin (KPI globaux)',
  },
  {
    path: '/api/admin/agencies',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    roles: [UserRole.ADMIN],
    description: 'CRUD agences',
  },
  {
    path: '/api/admin/users',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    roles: [UserRole.ADMIN],
    description: 'CRUD utilisateurs (tous roles)',
  },
  {
    path: '/api/admin/orders',
    methods: ['GET', 'PUT', 'DELETE'],
    roles: [UserRole.ADMIN],
    description: 'Gestion de tous les colis',
  },
  {
    path: '/api/admin/manifests',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN],
    description: 'Gestion des manifestes',
  },
  {
    path: '/api/admin/payments',
    methods: ['GET', 'PUT'],
    roles: [UserRole.ADMIN],
    description: 'Validation et suivi paiements',
  },
  {
    path: '/api/admin/invoices',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    roles: [UserRole.ADMIN],
    description: 'Gestion complete des factures',
  },
  {
    path: '/api/admin/incidents',
    methods: ['GET', 'PUT'],
    roles: [UserRole.ADMIN],
    description: 'Gestion des incidents',
  },
  {
    path: '/api/admin/reports',
    methods: ['GET', 'POST'],
    roles: [UserRole.ADMIN],
    description: 'Rapports et statistiques globaux',
  },
  {
    path: '/api/admin/system-settings',
    methods: ['GET', 'PUT'],
    roles: [UserRole.ADMIN],
    description: 'Parametres systeme',
  },
  {
    path: '/api/admin/audit-logs',
    methods: ['GET'],
    roles: [UserRole.ADMIN],
    description: "Journaux d'audit complets",
  },
  {
    path: '/api/admin/kpi',
    methods: ['GET'],
    roles: [UserRole.ADMIN],
    description: 'KPI globaux en temps reel',
  },

  // ============================================================
  // AGENCY
  // ============================================================
  {
    path: '/api/agency/dashboard',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: 'Dashboard agence (stock, revenus, staff)',
  },
  {
    path: '/api/agency/packages',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: "Gestion colis de l'agence",
  },
  {
    path: '/api/agency/manifests',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: "Gestion manifestes de l'agence",
  },
  {
    path: '/api/agency/invoices',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: "Facturation de l'agence",
  },
  {
    path: '/api/agency/payments',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: "Paiements de l'agence",
  },
  {
    path: '/api/agency/clients',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: "Clients en compte de l'agence",
  },
  {
    path: '/api/agency/staff',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: "Staff de l'agence (livreurs, chauffeurs, agents)",
  },
  {
    path: '/api/agency/incidents',
    methods: ['GET', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: "Incidents de l'agence",
  },
  {
    path: '/api/agency/reports',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY],
    requiresAgency: true,
    description: "Rapports de l'agence",
  },

  // ============================================================
  // AGENT D'AGENCE
  // ============================================================
  {
    path: '/api/agency-agent/dashboard',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Dashboard agent',
  },
  {
    path: '/api/agency-agent/packages/incoming',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Reception et scan colis entrants',
  },
  {
    path: '/api/agency-agent/packages/outgoing',
    methods: ['GET', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Expedition colis sortants',
  },
  {
    path: '/api/agency-agent/packages/history',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: "Historique colis de l'agence",
  },
  {
    path: '/api/agency-agent/invoices',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Creation et gestion factures client',
  },
  {
    path: '/api/agency-agent/payments',
    methods: ['GET', 'POST'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Encaissement et suivi paiements',
  },
  {
    path: '/api/agency-agent/clients-account',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Gestion clients en compte',
  },
  {
    path: '/api/agency-agent/incidents',
    methods: ['GET', 'POST'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Signalement incidents',
  },

  // ============================================================
  // LIVREUR (DRIVER)
  // ============================================================
  {
    path: '/api/driver/dashboard',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.DRIVER],
    description: 'Dashboard livreur',
  },
  {
    path: '/api/driver/missions',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.DRIVER],
    description: 'Liste des missions assignees',
  },
  {
    path: '/api/driver/mission/:id',
    methods: ['GET', 'PUT'],
    roles: [UserRole.DRIVER],
    description: "Detail et mise a jour d'une mission",
  },
  {
    path: '/api/driver/pickup/:id',
    methods: ['PUT'],
    roles: [UserRole.DRIVER],
    description: 'Confirmer ramassage (scan + photo)',
  },
  {
    path: '/api/driver/deliver/:id',
    methods: ['PUT'],
    roles: [UserRole.DRIVER],
    description: 'Confirmer livraison (scan + photo + signature)',
  },
  {
    path: '/api/driver/payment-collection',
    methods: ['POST'],
    roles: [UserRole.DRIVER],
    description: 'Encaisser paiement COD',
  },
  {
    path: '/api/driver/incidents',
    methods: ['POST'],
    roles: [UserRole.DRIVER],
    description: "Signaler incident lors d'une mission",
  },
  {
    path: '/api/driver/gps',
    methods: ['POST'],
    roles: [UserRole.DRIVER],
    description: 'Envoi position GPS',
  },

  // ============================================================
  // CHAUFFEUR (COURIER)
  // ============================================================
  {
    path: '/api/courier/dashboard',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.COURIER],
    description: 'Dashboard chauffeur',
  },
  {
    path: '/api/courier/routes',
    methods: ['GET'],
    roles: [UserRole.ADMIN, UserRole.AGENCY, UserRole.COURIER],
    description: 'Liste des trajets assignes',
  },
  {
    path: '/api/courier/route/:id',
    methods: ['GET', 'PUT'],
    roles: [UserRole.COURIER],
    description: "Detail et mise a jour d'un trajet",
  },
  {
    path: '/api/courier/load/:manifestId',
    methods: ['PUT'],
    roles: [UserRole.COURIER],
    description: 'Confirmer chargement (scan manifeste)',
  },
  {
    path: '/api/courier/unload/:manifestId',
    methods: ['PUT'],
    roles: [UserRole.COURIER],
    description: "Confirmer dechargement a l'agence B",
  },
  {
    path: '/api/courier/gps',
    methods: ['POST'],
    roles: [UserRole.COURIER],
    description: 'Envoi position GPS trajet',
  },
  {
    path: '/api/courier/incidents',
    methods: ['POST'],
    roles: [UserRole.COURIER],
    description: 'Signaler incident de trajet',
  },

  // ============================================================
  // CLIENT NORMAL
  // ============================================================
  {
    path: '/api/client/dashboard',
    methods: ['GET'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Dashboard client (mes envois)',
  },
  {
    path: '/api/client/shipments',
    methods: ['GET', 'POST'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Creer et lister ses envois',
  },
  {
    path: '/api/client/shipment/:id',
    methods: ['GET'],
    roles: [UserRole.NORMAL_CLIENT],
    description: "Detail et tracking d'un envoi",
  },
  {
    path: '/api/client/invoices',
    methods: ['GET'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Mes factures',
  },
  {
    path: '/api/client/notifications',
    methods: ['GET', 'PUT'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Mes notifications',
  },

  // ============================================================
  // CLIENT EN COMPTE (B2B)
  // ============================================================
  {
    path: '/api/account-client/dashboard',
    methods: ['GET'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Dashboard client B2B',
  },
  {
    path: '/api/account-client/shipments',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Gestion de tous ses envois',
  },
  {
    path: '/api/account-client/shipments/bulk',
    methods: ['POST'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Import en masse (CSV/Excel)',
  },
  {
    path: '/api/account-client/invoices',
    methods: ['GET'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Factures mensuelles consolidees',
  },
  {
    path: '/api/account-client/payments',
    methods: ['GET'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Historique paiements',
  },
  {
    path: '/api/account-client/reports',
    methods: ['GET'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: "Rapports d'activite B2B",
  },
  {
    path: '/api/account-client/notifications',
    methods: ['GET', 'PUT'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Notifications B2B',
  },
]

// ──────────────────────────────────────────────────────────
// Fonctions utilitaires
// ──────────────────────────────────────────────────────────

function matchPath(pattern: string, path: string): boolean {
  const pParts = pattern.split('/')
  const uParts = path.split('/')
  if (pParts.length !== uParts.length) return false
  return pParts.every((part, i) => part.startsWith(':') || part === uParts[i])
}

export function isRouteAccessible(path: string, method: string, role: UserRole): boolean {
  const route = ROUTE_CONFIG.find(
    (r) => r.path === path || matchPath(r.path, path)
  )
  if (!route) return false
  return (
    route.methods.includes(method.toUpperCase()) &&
    (route.roles.length === 0 || route.roles.includes(role))
  )
}

export function getRoutesByRole(role: UserRole): RouteConfig[] {
  return ROUTE_CONFIG.filter(
    (r) => r.roles.length === 0 || r.roles.includes(role)
  )
}

export function getPublicRoutes(): RouteConfig[] {
  return ROUTE_CONFIG.filter((r) => r.roles.length === 0)
}
