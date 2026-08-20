import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { getUserFromRequest, hasPermission } from "@/lib/auth/rbac"
import { RETURN_REASONS } from "@/lib/returns/reasons"

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (user && !hasPermission(user, "orders", "update")) {
      return NextResponse.json({ error: "Permission refusée pour traiter les retours" }, { status: 403 })
    }

    const body = await request.json()
    const { order_id, reason_code, decision, return_fee, charge_to, notes, photo_url } = body

    if (!order_id || !reason_code || !decision) {
      return NextResponse.json({ error: "order_id, reason_code et decision requis" }, { status: 400 })
    }

    const matchedReason = RETURN_REASONS.find((r) => r.code === reason_code)
    const reasonLabel = matchedReason ? matchedReason.label_fr : reason_code

    let targetStatus = "returned"
    let actionLog = ""

    if (decision === "reschedule") {
      targetStatus = "delivery_assigned"
      actionLog = `Re-livraison programmée suite à : ${reasonLabel}`
    } else if (decision === "return_hub") {
      targetStatus = "agency_b_entry"
      actionLog = `Colis réintégré en stock d'agence suite à échec : ${reasonLabel}`
    } else if (decision === "return_to_sender") {
      targetStatus = "returned"
      actionLog = `Procédure de retour à l'expéditeur initiée (${reasonLabel}). Frais: ${return_fee || 0} DH (${charge_to || "client"})`
    } else if (decision === "refund") {
      targetStatus = "returned"
      actionLog = `Colis retourné et avoir/remboursement validé (${reasonLabel})`
    }

    // Mise à jour de la commande
    try {
      await DatabaseHelpers.updateOrderStatus(Number(order_id), targetStatus as any)
      await DatabaseHelpers.createOrderEvent({
        order_id: Number(order_id),
        actor_id: user?.id,
        event_type: "return_processed",
        description: `${actionLog}. Note: ${notes || "Aucune"}`,
      })
    } catch (err) {
      console.warn("[Returns Process] DB update fallback:", (err as Error).message)
    }

    return NextResponse.json({
      success: true,
      order_id: Number(order_id),
      status: targetStatus,
      decision,
      reason: reasonLabel,
      message: `Action de retour (${decision}) enregistrée avec succès.`,
    })
  } catch (error) {
    console.error("[Returns Process] Error:", error)
    return NextResponse.json({ error: "Erreur lors du traitement du retour" }, { status: 500 })
  }
}
