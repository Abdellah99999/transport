/**
 * Modèle de données et gestion de la confirmation de commandes COD
 * Conforme à la séparation stricte : orders.status (10 statuts) vs orders.confirmation_status
 */

export type ConfirmationStatus =
  | "pending_confirmation"
  | "awaiting_confirmation"
  | "to_recall"
  | "confirmed"
  | "cancelled_by_customer"

export type AttemptResult = "unreachable" | "wrong_number" | "postponed" | "confirmed" | "refused"

export interface ConfirmationAttemptRecord {
  id: number
  order_id: number
  agent_id?: number
  attempted_at: string
  result: AttemptResult
  notes?: string
}

export interface ConfirmationRecord {
  order_id: number
  tracking_code: string
  client_id?: number
  customer_name: string
  customer_phone: string
  delivery_city: string
  delivery_address: string
  package_description: string
  cod_amount: number
  confirmation_status: ConfirmationStatus
  confirmation_attempt_count: number
  attempts: ConfirmationAttemptRecord[]
  last_call_at?: string
  next_recall_at?: string
  assigned_agent_id?: number
  notes?: string
  created_at: string
  updated_at: string
}

// In-memory store pour les commandes en file de confirmation
export const confirmationQueue = new Map<number, ConfirmationRecord>()

// Table globale des tentatives d'appel
export const confirmationAttemptsTable: ConfirmationAttemptRecord[] = []

// Données initiales de test
const mockInitials: ConfirmationRecord[] = [
  {
    order_id: 101,
    tracking_code: "TIZ-CONF-001",
    customer_name: "Youssef Bennani",
    customer_phone: "+212612345678",
    delivery_city: "Casablanca",
    delivery_address: "Maarif, Rue Jura",
    package_description: "Montre Homme Luxe + Bracelet",
    cod_amount: 350,
    confirmation_status: "pending_confirmation",
    confirmation_attempt_count: 0,
    attempts: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    order_id: 102,
    tracking_code: "TIZ-CONF-002",
    customer_name: "Meryem Alaoui",
    customer_phone: "+212623456789",
    delivery_city: "Rabat",
    delivery_address: "Agdal, Avenue Fal Ould Oumeir",
    package_description: "Robe Caftan Soie",
    cod_amount: 580,
    confirmation_status: "awaiting_confirmation",
    confirmation_attempt_count: 1,
    attempts: [
      {
        id: 1,
        order_id: 102,
        agent_id: 2,
        attempted_at: new Date(Date.now() - 3600000).toISOString(),
        result: "unreachable",
        notes: "Message WhatsApp de confirmation envoyé",
      },
    ],
    last_call_at: new Date(Date.now() - 3600000).toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    order_id: 103,
    tracking_code: "TIZ-CONF-003",
    customer_name: "Karim Tazi",
    customer_phone: "+212634567890",
    delivery_city: "Marrakech",
    delivery_address: "Gueliz, Boulevard Zerktouni",
    package_description: "Chaussures Cuir Véritable",
    cod_amount: 420,
    confirmation_status: "to_recall",
    confirmation_attempt_count: 2,
    attempts: [
      {
        id: 2,
        order_id: 103,
        agent_id: 2,
        attempted_at: new Date(Date.now() - 7200000).toISOString(),
        result: "unreachable",
        notes: "Sonnerie sans réponse",
      },
      {
        id: 3,
        order_id: 103,
        agent_id: 2,
        attempted_at: new Date(Date.now() - 3600000).toISOString(),
        result: "postponed",
        notes: "Client en réunion, demande rappel à 18h",
      },
    ],
    last_call_at: new Date(Date.now() - 3600000).toISOString(),
    next_recall_at: new Date(Date.now() + 3600000).toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

mockInitials.forEach((item) => {
  confirmationQueue.set(item.order_id, item)
  item.attempts.forEach((att) => confirmationAttemptsTable.push(att))
})
