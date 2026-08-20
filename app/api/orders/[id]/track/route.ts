import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const orderId = Number.parseInt(params.id)

    const trackingData = {
      order_id: orderId,
      status: "in_transit",
      driver_location: {
        latitude: 33.5812 + (Math.random() - 0.5) * 0.01,
        longitude: -7.5965 + (Math.random() - 0.5) * 0.01,
        timestamp: new Date().toISOString(),
      },
      estimated_arrival: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      distance_remaining: "2.3 km",
    }

    return NextResponse.json(trackingData)
  } catch (error) {
    console.error("[v0] Error fetching tracking data:", error)
    return NextResponse.json({ error: "Failed to fetch tracking data" }, { status: 500 })
  }
}
