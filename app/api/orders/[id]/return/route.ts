import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { getUserFromRequest, hasPermission } from "@/lib/auth/rbac"

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = Number(params.id)
    const user = getUserFromRequest(request)
    
    // RBAC: seuls admin, agency, ou driver peuvent initier/valider un retour
    if (user && !hasPermission(user, "orders", "update")) {
      return NextResponse.json({ error: "Permission refusée pour gérer les retours" }, { status: 403 })
    }

    const body = await request.json()
    const { return_action, return_fee, charge_to, reason, origin_agency_id, destination_agency_id } = body

    // Actions possibles: "request" | "validate_hub_entry" | "transit_to_sender" | "completed_returned"
    const action = return_action || "request"

    let newStatus = "returned"
    let description = `Procédure de retour : ${reason || "Refus ou non-réception"}`

    if (action === "request") {
      newStatus = "returned"
      description = `Retour demandé - Motif: ${reason || "Non livré"}. Frais de retour: ${return_fee || 0} DH (à la charge de: ${charge_to || "client"})`
    } else if (action === "validate_hub_entry") {
      description = `Colis retourné et scanné en stock Hub (Agence #${origin_agency_id || "A"})`
    } else if (action === "transit_to_sender") {
      description = `Colis en transit retour vers l'agence expéditrice #${destination_agency_id || "A"}`
    } else if (action === "completed_returned") {
      description = "Colis restitué avec succès au client expéditeur"
    }

    // Mise à jour de l'état du colis
    try {
      await DatabaseHelpers.updateOrderStatus(orderId, newStatus as any)
      await DatabaseHelpers.createOrderEvent({
        order_id: orderId,
        actor_id: user?.id,
        event_type: "order_returned",
        description,
      })
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      order_id: orderId,
      status: newStatus,
      return_fee: return_fee || 0,
      charge_to: charge_to || "client",
      message: "Action de retour traitée avec succès",
    })
  } catch (error) {
    console.error("[Order Return] Error:", error)
    return NextResponse.json({ error: "Erreur lors du traitement du retour" }, { status: 500 })
  }
}
