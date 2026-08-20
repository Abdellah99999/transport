import { type NextRequest, NextResponse } from "next/server"
import { confirmationQueue } from "@/lib/confirmation/workflow"
import { getUserFromRequest } from "@/lib/auth/rbac"

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const search = searchParams.get("search")?.toLowerCase()

    let items = Array.from(confirmationQueue.values())

    if (status && status !== "all") {
      items = items.filter((item) => item.confirmation_status === status)
    }

    if (search) {
      items = items.filter(
        (item) =>
          item.customer_name.toLowerCase().includes(search) ||
          item.customer_phone.includes(search) ||
          item.tracking_code.toLowerCase().includes(search) ||
          item.delivery_city.toLowerCase().includes(search)
      )
    }

    // Statistiques résumées
    const stats = {
      total: items.length,
      pending: items.filter((i) => i.confirmation_status === "pending_confirmation").length,
      awaiting_whatsapp: items.filter((i) => i.confirmation_status === "awaiting_confirmation").length,
      to_recall: items.filter((i) => i.confirmation_status === "to_recall").length,
      unreachable: items.filter((i) => i.confirmation_status.startsWith("unreachable_")).length,
      confirmed: items.filter((i) => i.confirmation_status === "confirmed").length,
      cancelled: items.filter((i) => i.confirmation_status === "cancelled_by_customer").length,
    }

    return NextResponse.json({
      success: true,
      stats,
      queue: items,
    })
  } catch (error) {
    console.error("[Confirmation Queue] Error:", error)
    return NextResponse.json({ error: "Erreur chargement file de confirmation" }, { status: 500 })
  }
}
