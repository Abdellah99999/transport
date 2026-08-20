import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const orderId = Number(params.id)
    const body = await request.json()
    const rating = Number(body.rating)
    const comment = body.comment

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Invalid rating" }, { status: 400 })
    }

    await DatabaseHelpers.addOrderRating(orderId, rating, comment)

    return NextResponse.json({ success: true, message: "Rating submitted" })
  } catch (error) {
    console.error("[api] Error submitting rating:", error)
    const msg = (error as any)?.message || String(error)
    if (msg.includes("Order not found")) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }
    return NextResponse.json({ error: "Failed to submit rating" }, { status: 500 })
  }
}
