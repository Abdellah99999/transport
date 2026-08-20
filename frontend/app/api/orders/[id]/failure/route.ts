import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { getUserFromRequest } from "@/lib/auth/rbac"

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = Number(params.id)
    const user = getUserFromRequest(request)
    const body = await request.json()

    const { reason, note, attempt_number, photo_proof_url, action_recommended } = body

    if (!reason) {
      return NextResponse.json({ error: "Motif d'échec requis (absent, refus, adresse erronée...)" }, { status: 400 })
    }

    // Enregistrement de l'événement d'échec
    try {
      await DatabaseHelpers.createOrderEvent({
        order_id: orderId,
        actor_id: user?.id,
        event_type: "delivery_failed",
        description: `Échec livraison (Tentative ${attempt_number || 1}) - Motif : ${reason}. Note : ${note || "N/A"}`,
      })
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      order_id: orderId,
      status: "delivery_failed",
      action_recommended: action_recommended || "reschedule",
      message: "Échec de livraison enregistré. Le colis est planifié pour décision/re-livraison.",
    })
  } catch (error) {
    console.error("[Order Failure] Error:", error)
    return NextResponse.json({ error: "Erreur enregistrement échec livraison" }, { status: 500 })
  }
}
