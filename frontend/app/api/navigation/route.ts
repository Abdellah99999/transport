import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { pickup_address, delivery_address } = await request.json()

    const directions = {
      distance: "4.2 km",
      duration: "18 min",
      route_url: `https://www.google.com/maps/dir/${encodeURIComponent(pickup_address)}/${encodeURIComponent(delivery_address)}`,
      steps: [
        "Dirigez-vous vers le nord sur Rue Mohammed V",
        "Tournez à droite sur Avenue Hassan II",
        "Continuez tout droit pendant 2.1 km",
        "Tournez à gauche sur Boulevard Zerktouni",
        "Arrivée à destination sur votre droite",
      ],
    }

    return NextResponse.json(directions)
  } catch (error) {
    console.error("[v0] Error getting directions:", error)
    return NextResponse.json({ error: "Failed to get directions" }, { status: 500 })
  }
}
