import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { origin, destination } = await request.json()

    if (!origin || !destination) {
      return NextResponse.json({ error: "Origin and destination are required" }, { status: 400 })
    }

    console.log("[v0] Calculating distance between:", origin, "and", destination)

    const toRadians = (degrees: number) => degrees * (Math.PI / 180)

    const R = 6371 // Earth's radius in kilometers
    const dLat = toRadians(destination.lat - origin.lat)
    const dLon = toRadians(destination.lng - origin.lng)

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRadians(origin.lat)) * Math.cos(toRadians(destination.lat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    const distanceKm = R * c

    // Calculate estimated time (average urban speed: 25 km/h)
    const averageSpeed = 25
    const timeHours = distanceKm / averageSpeed
    const timeMinutes = Math.ceil(timeHours * 60)

    // Calculate delivery fee based on distance
    const baseFee = 10 // Base fee in DH
    const perKmFee = 3 // Fee per km in DH
    const deliveryFee = baseFee + distanceKm * perKmFee

    const result = {
      distance: {
        value: Math.round(distanceKm * 1000), // in meters
        text: `${distanceKm.toFixed(1)} km`,
      },
      duration: {
        value: timeMinutes * 60, // in seconds
        text: timeMinutes < 60 ? `${timeMinutes} min` : `${Math.floor(timeMinutes / 60)}h ${timeMinutes % 60}min`,
      },
      delivery_fee: Math.round(deliveryFee),
      origin: origin,
      destination: destination,
    }

    console.log("[v0] Distance calculation result:", result)
    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] Distance calculation error:", error)
    return NextResponse.json({ error: "Failed to calculate distance" }, { status: 500 })
  }
}
