/**
 * Énumération de tous les rôles de l'application Tizla Delivery
 */
export enum UserRole {
  // Niveau Super Admin
  SUPER_ADMIN = 'super_admin',
  
  // Niveau Admin
  ADMIN = 'admin',
  
  // Niveau Agence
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
}

/**
 * Ressources de l'application
 */
export enum ResourceType {
  // Gestion Système
  ADMIN = 'admin',
  AGENCY = 'agency',
  USER = 'user',
  SYSTEM_CONFIG = 'system_config',
  AUDIT_LOG = 'audit_log',
  
  // Gestion Logistique
  PACKAGE = 'package',
  SHIPMENT = 'shipment',
  ROUTE = 'route',
  
  // Gestion Financière
  INVOICE = 'invoice',
  PAYMENT = 'payment',
  TRANSACTION = 'transaction',
  
  // Gestion Client
  CLIENT = 'client',
  ACCOUNT_CLIENT = 'account_client',
  
  // Incident
  INCIDENT = 'incident',
  
  // Reporting
  REPORT = 'report',
  STATISTICS = 'statistics',
}

/**
 * Interface pour une permission
 */
export interface Permission {
  id: string;
  resource: ResourceType;
  action: ActionType;
  condition?: 'own_agency' | 'own_missions' | 'own_shipments' | 'none';
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Interface pour un utilisateur
 */
export interface User {
  id: string;
  email: string;
  password?: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  agencyId?: string;
  adminId?: string;
  isActive: boolean;
  permissions: Permission[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Interface pour une agence
 */
export interface Agency {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  latitude?: number;
  longitude?: number;
  adminId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Interface pour un client
 */
export interface Client {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  companyName?: string;
  role: 'normal_client' | 'account_client';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Interface pour un colis
 */
export interface Package {
  id: string;
  trackingNumber: string;
  clientId: string;
  agencyId: string;
  originAddress: string;
  destinationAddress: string;
  weight?: number;
  status: 'pending' | 'pickup' | 'in_transit' | 'delivered' | 'failed' | 'returned';
  driverId?: string;
  courierId?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Interface pour une facture
 */
export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  agencyId: string;
  amount: number;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  billingDate: Date;
  dueDate: Date;
  packages?: Package[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Interface pour un paiement
 */
export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  method: 'online' | 'cash' | 'check' | 'bank_transfer';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  transactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Interface pour un incident
 */
export interface Incident {
  id: string;
  packageId: string;
  type: 'damaged' | 'lost' | 'refused' | 'absent_client' | 'other';
  description: string;
  reportedBy: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Contexte d'authentification
 */
export interface AuthContext {
  userId: string;
  email: string;
  role: UserRole;
  agencyId?: string;
  adminId?: string;
  permissions: Permission[];
  isAuthenticated: boolean;
}

/**
 * Réponse d'authentification
 */
export interface AuthResponse {
  success: boolean;
  user?: User;
  token?: string;
  refreshToken?: string;
  message?: string;
}
