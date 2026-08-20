/**
 * Gestion d'équipe & commissions des agents de confirmation (Anti-Fraude)
 * Règle : La commission n'est calculée et débloquée que si le colis atteint 'delivered'.
 */

export interface TeamMember {
  id: number
  user_id?: number
  name: string
  role: "confirmation_agent" | "dispatcher" | "support_agent"
  agency_id?: number
  client_id?: number
  phone: string
  commission_per_delivered_order: number // ex: 3.50 DH par colis livré
  total_confirmed_orders: number
  total_delivered_orders: number
  total_returned_orders: number
  is_active: boolean
}

export const mockTeamMembers: TeamMember[] = [
  {
    id: 1,
    name: "Houda Mansouri",
    role: "confirmation_agent",
    phone: "+212611223344",
    commission_per_delivered_order: 3.5,
    total_confirmed_orders: 150,
    total_delivered_orders: 135,
    total_returned_orders: 15,
    is_active: true,
  },
  {
    id: 2,
    name: "Salma Bennani",
    role: "confirmation_agent",
    phone: "+212622334455",
    commission_per_delivered_order: 3.5,
    total_confirmed_orders: 200,
    total_delivered_orders: 130,
    total_returned_orders: 70, // 35% de retours -> Alerte Fraude
    is_active: true,
  },
]

export interface AgentPerformanceAudit {
  agent_id: number
  agent_name: string
  total_confirmed: number
  total_delivered: number
  total_returned: number
  delivery_success_rate: number
  return_rate: number
  payable_commission: number
  is_fraud_alert: boolean
  warning?: string
}

export function auditAgentCommissionAndFraud(member: TeamMember): AgentPerformanceAudit {
  const confirmed = member.total_confirmed_orders || 1
  const returnRate = Math.round((member.total_returned_orders / confirmed) * 100)
  const deliveryRate = Math.round((member.total_delivered_orders / confirmed) * 100)

  // ⚠️ Règle Anti-Fraude : Commission payée UNIQUEMENT sur les colis réellement livrés
  const payable_commission = Math.round(member.total_delivered_orders * member.commission_per_delivered_order * 100) / 100

  // Détection d'anomalie si le taux de retour de l'agent dépasse 30%
  const is_fraud_alert = returnRate > 30

  return {
    agent_id: member.id,
    agent_name: member.name,
    total_confirmed: member.total_confirmed_orders,
    total_delivered: member.total_delivered_orders,
    total_returned: member.total_returned_orders,
    delivery_success_rate: deliveryRate,
    return_rate: returnRate,
    payable_commission,
    is_fraud_alert,
    warning: is_fraud_alert
      ? `Alerte Fraude : Taux de retour anormalement élevé (${returnRate}% > 30%). Audit recommandé des confirmations.`
      : undefined,
  }
}
