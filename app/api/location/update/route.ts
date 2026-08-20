import { type NextRequest, NextResponse } from "next/server"
import { getUserFromRequest } from "@/lib/auth/rbac"

// In-memory store for driver locations
export const driverLiveLocations = new Map<
  number,
  {
    driver_id: number
    order_id?: number
    latitude: number
    longitude: number
    speed?: number
    heading?: number
    updated_at: string
  }
>()

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    const body = await request.json()

    const { driver_id, order_id, latitude, longitude, speed, heading } = body
    const targetDriverId = driver_id || user?.id || 1

    if (latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: "Coordonnées latitude/longitude requises" }, { status: 400 })
    }

    const locationData = {
      driver_id: targetDriverId,
      order_id: order_id ? Number(order_id) : undefined,
      latitude: Number(latitude),
      longitude: Number(longitude),
      speed: speed ? Number(speed) : undefined,
      heading: heading ? Number(heading) : undefined,
      updated_at: new Date().toISOString(),
    }

    driverLiveLocations.set(targetDriverId, locationData)

    return NextResponse.json({
      success: true,
      location: locationData,
      message: "Position GPS mise à jour",
    })
  } catch (error) {
    console.error("[Location Update] Error:", error)
    return NextResponse.json({ error: "Erreur mise à jour position" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const driverId = searchParams.get("driver_id")

  if (driverId) {
    const loc = driverLiveLocations.get(Number(driverId))
    return NextResponse.json({ location: loc || null })
  }

  return NextResponse.json({ locations: Array.from(driverLiveLocations.values()) })
}
