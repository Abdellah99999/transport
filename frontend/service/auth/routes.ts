/**
 * Configuration des routes par rôle
 * Définit les routes accessibles pour chaque rôle
 */

import { UserRole } from '../types/roles';

export interface RouteConfig {
  path: string;
  methods: string[];
  roles: UserRole[];
  requiresAgency?: boolean;
  description: string;
}

/**
 * Configuration de toutes les routes de l'application
 */
export const ROUTE_CONFIG: RouteConfig[] = [
  // ==================== AUTHENTIFICATION ====================
  {
    path: '/api/auth/login',
    methods: ['POST'],
    roles: [], // Public
    description: 'Login utilisateur',
  },
  {
    path: '/api/auth/logout',
    methods: ['POST'],
    roles: Object.values(UserRole),
    description: 'Logout utilisateur',
  },
  {
    path: '/api/auth/refresh',
    methods: ['POST'],
    roles: Object.values(UserRole),
    description: 'Refresh token',
  },

  // ==================== SUPER ADMIN ====================
  {
    path: '/api/admin/super-admin/dashboard',
    methods: ['GET'],
    roles: [UserRole.SUPER_ADMIN],
    description: 'Dashboard Super Admin',
  },
  {
    path: '/api/admin/super-admin/admins',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    roles: [UserRole.SUPER_ADMIN],
    description: 'Gestion des Admins',
  },
  {
    path: '/api/admin/super-admin/agencies',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    roles: [UserRole.SUPER_ADMIN],
    description: 'Gestion des Agences',
  },
  {
    path: '/api/admin/super-admin/system-settings',
    methods: ['GET', 'PUT'],
    roles: [UserRole.SUPER_ADMIN],
    description: 'Paramètres système',
  },
  {
    path: '/api/admin/super-admin/audit-logs',
    methods: ['GET'],
    roles: [UserRole.SUPER_ADMIN],
    description: 'Logs d\'audit',
  },
  {
    path: '/api/admin/super-admin/reports',
    methods: ['GET', 'POST'],
    roles: [UserRole.SUPER_ADMIN],
    description: 'Rapports globaux',
  },

  // ==================== ADMIN ====================
  {
    path: '/api/admin/dashboard',
    methods: ['GET'],
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
    description: 'Dashboard Admin',
  },
  {
    path: '/api/admin/agencies',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
    requiresAgency: true,
    description: 'Gestion des agences',
  },
  {
    path: '/api/admin/users',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
    requiresAgency: true,
    description: 'Gestion des utilisateurs',
  },
  {
    path: '/api/admin/payments/validate',
    methods: ['GET', 'PUT'],
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
    description: 'Validation des paiements',
  },
  {
    path: '/api/admin/invoices/validate',
    methods: ['GET', 'PUT'],
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
    description: 'Validation des factures',
  },
  {
    path: '/api/admin/incidents',
    methods: ['GET', 'PUT'],
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
    description: 'Gestion des incidents',
  },
  {
    path: '/api/admin/reports',
    methods: ['GET', 'POST'],
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
    description: 'Rapports Admin',
  },

  // ==================== AGENT D'AGENCE ====================
  {
    path: '/api/agency/dashboard',
    methods: ['GET'],
    roles: [UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Dashboard Agence',
  },
  {
    path: '/api/agency/packages/incoming',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Colis entrants',
  },
  {
    path: '/api/agency/packages/outgoing',
    methods: ['GET', 'PUT'],
    roles: [UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Colis sortants',
  },
  {
    path: '/api/agency/packages/history',
    methods: ['GET'],
    roles: [UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Historique des colis',
  },
  {
    path: '/api/agency/invoices',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Gestion des factures',
  },
  {
    path: '/api/agency/payments',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Gestion des paiements',
  },
  {
    path: '/api/agency/clients-account',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Clients en compte',
  },
  {
    path: '/api/agency/incidents',
    methods: ['GET', 'POST', 'PUT'],
    roles: [UserRole.AGENCY_AGENT],
    requiresAgency: true,
    description: 'Signalement incidents',
  },

  // ==================== LIVREUR ====================
  {
    path: '/api/driver/dashboard',
    methods: ['GET'],
    roles: [UserRole.DRIVER],
    description: 'Dashboard Livreur',
  },
  {
    path: '/api/driver/missions',
    methods: ['GET'],
    roles: [UserRole.DRIVER],
    description: 'Liste des missions',
  },
  {
    path: '/api/driver/mission/:id',
    methods: ['GET', 'PUT'],
    roles: [UserRole.DRIVER],
    description: 'Détail mission',
  },
  {
    path: '/api/driver/pickup',
    methods: ['PUT'],
    roles: [UserRole.DRIVER],
    description: 'Confirmer ramassage',
  },
  {
    path: '/api/driver/delivery',
    methods: ['PUT'],
    roles: [UserRole.DRIVER],
    description: 'Confirmer livraison',
  },
  {
    path: '/api/driver/payment-collection',
    methods: ['POST', 'PUT'],
    roles: [UserRole.DRIVER],
    description: 'Encaissement à la livraison',
  },
  {
    path: '/api/driver/incidents/report',
    methods: ['POST'],
    roles: [UserRole.DRIVER],
    description: 'Signaler incident',
  },
  {
    path: '/api/driver/gps-tracking',
    methods: ['POST', 'GET'],
    roles: [UserRole.DRIVER],
    description: 'Suivi GPS',
  },

  // ==================== CHAUFFEUR ====================
  {
    path: '/api/courier/dashboard',
    methods: ['GET'],
    roles: [UserRole.COURIER],
    description: 'Dashboard Chauffeur',
  },
  {
    path: '/api/courier/routes',
    methods: ['GET'],
    roles: [UserRole.COURIER],
    description: 'Liste des trajets',
  },
  {
    path: '/api/courier/route/:id',
    methods: ['GET', 'PUT'],
    roles: [UserRole.COURIER],
    description: 'Détail trajet',
  },
  {
    path: '/api/courier/loading',
    methods: ['PUT'],
    roles: [UserRole.COURIER],
    description: 'Confirmer chargement',
  },
  {
    path: '/api/courier/gps-tracking',
    methods: ['POST', 'GET'],
    roles: [UserRole.COURIER],
    description: 'Suivi GPS trajet',
  },
  {
    path: '/api/courier/delivery-confirmation',
    methods: ['PUT'],
    roles: [UserRole.COURIER],
    description: 'Confirmer livraison',
  },

  // ==================== CLIENT NORMAL ====================
  {
    path: '/api/client/dashboard',
    methods: ['GET'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Dashboard Client',
  },
  {
    path: '/api/client/create-shipment',
    methods: ['POST'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Créer un envoi',
  },
  {
    path: '/api/client/shipments',
    methods: ['GET'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Liste des envois',
  },
  {
    path: '/api/client/shipment/:id',
    methods: ['GET'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Détail envoi',
  },
  {
    path: '/api/client/invoices',
    methods: ['GET'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Mes factures',
  },
  {
    path: '/api/client/notifications',
    methods: ['GET'],
    roles: [UserRole.NORMAL_CLIENT],
    description: 'Mes notifications',
  },

  // ==================== CLIENT EN COMPTE ====================
  {
    path: '/api/account-client/dashboard',
    methods: ['GET'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Dashboard Client Compte',
  },
  {
    path: '/api/account-client/shipments',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Gestion envois',
  },
  {
    path: '/api/account-client/shipments/bulk',
    methods: ['POST'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Import en masse',
  },
  {
    path: '/api/account-client/invoices',
    methods: ['GET', 'POST'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Factures mensuelles',
  },
  {
    path: '/api/account-client/payments',
    methods: ['GET', 'POST'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Gestion paiements',
  },
  {
    path: '/api/account-client/reports',
    methods: ['GET', 'POST'],
    roles: [UserRole.ACCOUNT_CLIENT],
    description: 'Rapports personnalisés',
  },
];

/**
 * Fonction pour vérifier si une route est accessible pour un rôle
 */
export function isRouteAccessible(
  path: string,
  method: string,
  role: UserRole
): boolean {
  const route = ROUTE_CONFIG.find(r => r.path === path || matchPath(r.path, path));

  if (!route) {
    return false;
  }

  return (
    route.methods.includes(method.toUpperCase()) &&
    (route.roles.length === 0 || route.roles.includes(role))
  );
}

/**
 * Fonction utilitaire pour matcher les chemins avec paramètres
 */
function matchPath(pattern: string, path: string): boolean {
  const patternParts = pattern.split('/');
  const pathParts = path.split('/');

  if (patternParts.length !== pathParts.length) {
    return false;
  }

  return patternParts.every((part, index) => {
    if (part.startsWith(':')) {
      return true; // Paramètre
    }
    return part === pathParts[index];
  });
}

/**
 * Fonction pour obtenir les routes d'un rôle
 */
export function getRoutesByRole(role: UserRole): RouteConfig[] {
  return ROUTE_CONFIG.filter(
    route => route.roles.length === 0 || route.roles.includes(role)
  );
}

/**
 * Fonction pour obtenir toutes les routes publiques
 */
export function getPublicRoutes(): RouteConfig[] {
  return ROUTE_CONFIG.filter(route => route.roles.length === 0);
}
