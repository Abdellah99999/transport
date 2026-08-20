/**
 * Énumération des rôles de l'application Tizla Delivery
 * 7 rôles : admin | agency | agency_agent | driver | courier | normal_client | account_client
 */
export enum UserRole {
  // Niveau Administrateur (accès total)
  ADMIN = 'admin',

  // Niveau Agence (entité logistique)
  AGENCY = 'agency',

  // Niveau Opérationnel Interne
  AGENCY_AGENT = 'agency_agent',
  DRIVER = 'driver',
  COURIER = 'courier',

  // Niveau Client
  NORMAL_CLIENT = 'normal_client',
  ACCOUNT_CLIENT = 'account_client',
}

/**
 * Types d'actions possibles sur les ressources
 */
export enum ActionType {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  VALIDATE = 'validate',
  EXPORT = 'export',
  SCAN = 'scan',
}

/**
 * Ressources de l'application
 */
export enum ResourceType {
  // Système
  SYSTEM_CONFIG = 'system_config',
  AUDIT_LOG = 'audit_log',

  // Entités Métier
  AGENCY = 'agency',
  USER = 'user',

  // Logistique
  PACKAGE = 'package',
  SHIPMENT = 'shipment',
  MANIFEST = 'manifest',
  ROUTE = 'route',

  // Finance
  INVOICE = 'invoice',
  PAYMENT = 'payment',

  // Client
  CLIENT = 'client',

  // Suivi & Incidents
  INCIDENT = 'incident',
  GPS_TRACKING = 'gps_tracking',

  // Rapports
  REPORT = 'report',
  STATISTICS = 'statistics',
}

/**
 * Interface pour une permission
 */
export interface Permission {
  id: string
  resource: ResourceType
  action: ActionType
  condition?: 'own_agency' | 'own_missions' | 'own_shipments' | 'own_routes'
}

/**
 * Interface Utilisateur
 */
export interface User {
  id: string
  email: string
  password?: string
  firstName: string
  lastName: string
  phone?: string
  role: UserRole
  agencyId?: string        // Pour agency | agency_agent | driver | courier
  companyName?: string     // Pour account_client
  companyRC?: string
  creditLimit?: number
  isActive: boolean
  permissions: Permission[]
  createdAt: Date
  updatedAt: Date
}

/**
 * Interface Agence
 */
export interface Agency {
  id: string
  name: string
  code: string
  city: string
  wilaya?: string
  address: string
  phone?: string
  email?: string
  agencyType: 'hub' | 'warehouse_a' | 'warehouse_b' | 'distribution_center'
  isActive: boolean
  capacity: number
  createdAt: Date
  updatedAt: Date
}

/**
 * Statuts d'un colis
 */
export type OrderStatus =
  | 'pending'
  | 'assigned'
  | 'picked_up'
  | 'agency_a_entry'
  | 'transit_prep'
  | 'inter_agency_transit'
  | 'agency_b_entry'
  | 'delivery_assigned'
  | 'delivering'
  | 'delivered'
  | 'paid'
  | 'cancelled'

/**
 * Contexte d'authentification
 */
export interface AuthContext {
  userId: string
  email: string
  role: UserRole
  agencyId?: string
  permissions: Permission[]
  isAuthenticated: boolean
}

/**
 * Réponse d'authentification
 */
export interface AuthResponse {
  success: boolean
  user?: User
  token?: string
  refreshToken?: string
  message?: string
}
