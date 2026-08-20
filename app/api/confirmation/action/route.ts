import { type NextRequest, NextResponse } from "next/server"
import {
  confirmationQueue,
  confirmationAttemptsTable,
  type ConfirmationStatus,
  type AttemptResult,
  type ConfirmationAttemptRecord,
} from "@/lib/confirmation/workflow"
import { getUserFromRequest } from "@/lib/auth/rbac"
import { DatabaseHelpers } from "@service/database"
import { sendOrderConfirmationMessage } from "@/lib/confirmation/whatsapp"

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    const body = await request.json()
    const { order_id, action, notes, recall_time, updated_address, updated_city } = body

    if (!order_id || !action) {
      return NextResponse.json({ error: "order_id et action requis" }, { status: 400 })
    }

    const item = confirmationQueue.get(Number(order_id))
    if (!item) {
      return NextResponse.json({ error: "Commande introuvable dans la file de confirmation" }, { status: 404 })
    }

    const now = new Date().toISOString()
    let newStatus: ConfirmationStatus = item.confirmation_status
    let attemptResult: AttemptResult = "unreachable"

    if (action === "send_whatsapp") {
      newStatus = "awaiting_confirmation"
      attemptResult = "unreachable"
      await sendOrderConfirmationMessage({
        order_id: item.order_id,
        tracking_code: item.tracking_code,
        recipient_phone: item.customer_phone,
        recipient_name: item.customer_name,
        cod_amount: item.cod_amount,
        delivery_city: item.delivery_city,
      })
    } else if (action === "call_unreachable") {
      item.confirmation_attempt_count += 1
      attemptResult = "unreachable"
      newStatus = item.confirmation_attempt_count >= 5 ? "to_recall" : "pending_confirmation"
      item.last_call_at = now
    } else if (action === "schedule_recall") {
      item.confirmation_attempt_count += 1
      attemptResult = "postponed"
      newStatus = "to_recall"
      item.next_recall_at = recall_time || new Date(Date.now() + 2 * 3600000).toISOString()
      item.last_call_at = now
    } else if (action === "confirm") {
      newStatus = "confirmed"
      attemptResult = "confirmed"
      item.notes = notes || "Confirmé par téléphone"
      if (updated_address) item.delivery_address = updated_address
      if (updated_city) item.delivery_city = updated_city

      // ⚠️ orders.status progresse vers 'assigned' UNIQUEMENT quand confirmation_status = 'confirmed'
      try {
        await DatabaseHelpers.updateOrderStatus(item.order_id, "assigned")
      } catch {
        // ignore
      }
    } else if (action === "cancel") {
      newStatus = "cancelled_by_customer"
      attemptResult = "refused"
      item.notes = notes || "Annulé / Refusé par le client"

      try {
        await DatabaseHelpers.updateOrderStatus(item.order_id, "cancelled")
      } catch {
        // ignore
      }
    }

    // Enregistrement de la tentative individuelle dans la table `confirmation_attempts`
    const attemptRecord: ConfirmationAttemptRecord = {
      id: Date.now(),
      order_id: item.order_id,
      agent_id: user?.id,
      attempted_at: now,
      result: attemptResult,
      notes: notes || `Action : ${action}`,
    }

    item.attempts.push(attemptRecord)
    confirmationAttemptsTable.push(attemptRecord)

    item.confirmation_status = newStatus
    item.updated_at = now
    if (notes) item.notes = notes
    if (user?.id) item.assigned_agent_id = user.id

    confirmationQueue.set(Number(order_id), item)

    return NextResponse.json({
      success: true,
      order: item,
      attempt_logged: attemptRecord,
      message: `Tentative enregistrée (${attemptResult}). Statut confirmation: ${newStatus}`,
    })
  } catch (error) {
    console.error("[Confirmation Action] Error:", error)
    return NextResponse.json({ error: "Erreur exécution action de confirmation" }, { status: 500 })
  }
}
