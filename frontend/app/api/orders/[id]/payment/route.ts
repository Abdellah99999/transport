import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { requireRole } from "@/lib/auth/require-role"

const ALLOWED = ["agency", "agency_agent", "admin", "super_admin"]

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(request, ALLOWED)
  if (auth instanceof NextResponse) return auth
  try {
    const { amount, payment_method, notes } = await request.json()
    if (!amount || !payment_method) {
      return NextResponse.json({ error: "amount et payment_method requis" }, { status: 400 })
    }
    if (!["cash", "cheque", "bank_transfer", "ccp", "online"].includes(payment_method)) {
      return NextResponse.json({ error: "Méthode de paiement invalide" }, { status: 400 })
    }
    const paymentId = await DatabaseHelpers.recordPayment({
      order_id: Number(params.id),
      // collected_by vient de l'identité vérifiée par le token, jamais du corps
      // de la requête (sinon n'importe qui pourrait attribuer l'encaissement à
      // un autre agent).
      collected_by: auth.id,
      amount,
      payment_method,
      notes,
    })
    return NextResponse.json({ success: true, payment_id: paymentId })
  } catch (error) {
    return NextResponse.json({ error: "Échec de l'enregistrement du paiement" }, { status: 500 })
  }
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(request, ALLOWED)
  if (auth instanceof NextResponse) return auth
  try {
    const payments = await DatabaseHelpers.getPaymentsByOrder(Number(params.id))
    return NextResponse.json({ payments })
  } catch (error) {
    return NextResponse.json({ error: "Échec de récupération des paiements" }, { status: 500 })
  }
}
