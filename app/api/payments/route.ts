import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"
import { PaymentCreateSchema } from "@/lib/validations/payments"
import { getUserFromRequest, hasPermission } from "@/lib/auth/rbac"

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (user && !hasPermission(user, "payments", "create")) {
      return NextResponse.json({ error: "Permission refusée pour enregistrer un paiement" }, { status: 403 })
    }

    const rawData = await request.json()

    // 1. Validation Zod
    const validation = PaymentCreateSchema.safeParse(rawData)
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Données de paiement invalides",
          details: validation.error.errors.map((e) => ({ path: e.path.join("."), message: e.message })),
        },
        { status: 400 }
      )
    }

    const data = validation.data

    // Create payment record
    const result = await DatabaseHelpers.createPayment({
      order_id: data.order_id,
      amount: data.amount,
      currency: "MAD",
      payment_method: data.payment_method,
      transaction_id: data.reference_number,
    })

    // Update order payment status
    try {
      await DatabaseHelpers.updateOrderStatus(data.order_id, "paid")
    } catch (err) {
      const msg = (err as any)?.message || String(err)
      if (msg.includes("Order not found")) {
        return NextResponse.json({ error: "Commande non trouvée" }, { status: 404 })
      }
      throw err
    }

    return NextResponse.json({
      success: true,
      payment_id: result.id,
      message: "Paiement traité avec succès",
    }, { status: 201 })
  } catch (error) {
    console.error("[Payments] Payment processing error:", error)
    return NextResponse.json({ error: "Erreur de traitement du paiement" }, { status: 500 })
  }
}
