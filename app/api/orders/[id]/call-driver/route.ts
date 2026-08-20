import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const orderId = Number.parseInt(params.id)

    console.log("[v0] Initiating call for order:", orderId)

    // In a real app, this would integrate with a calling service
    return NextResponse.json({
      success: true,
      message: "Appel en cours vers le livreur",
      driver_phone: "+212 600 000 003",
    })
  } catch (error) {
    console.error("[v0] Error calling driver:", error)
    return NextResponse.json({ error: "Failed to call driver" }, { status: 500 })
  }
}
