import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { address } = await request.json()

    if (!address) {
      return NextResponse.json({ error: "Address is required" }, { status: 400 })
    }

    console.log("[v0] Geocoding address:", address)

    const mockCoordinates: { [key: string]: { lat: number; lng: number } } = {
      casablanca: { lat: 33.5731, lng: -7.5898 },
      rabat: { lat: 34.0209, lng: -6.8416 },
      marrakech: { lat: 31.6295, lng: -7.9811 },
      fes: { lat: 34.0181, lng: -5.0078 },
      tangier: { lat: 35.7595, lng: -5.834 },
      agadir: { lat: 30.4278, lng: -9.5981 },
      meknes: { lat: 33.8935, lng: -5.5473 },
      oujda: { lat: 34.6814, lng: -1.9086 },
      kenitra: { lat: 34.261, lng: -6.5802 },
      tetouan: { lat: 35.5889, lng: -5.3626 },
    }

    const lowerAddress = address.toLowerCase()
    let coordinates = { lat: 33.5731, lng: -7.5898 } // Default to Casablanca

    // Find matching city
    for (const [city, coords] of Object.entries(mockCoordinates)) {
      if (lowerAddress.includes(city)) {
        coordinates = coords
        break
      }
    }

    // Add some randomization for more realistic results
    coordinates.lat += (Math.random() - 0.5) * 0.01
    coordinates.lng += (Math.random() - 0.5) * 0.01

    const result = {
      address: address,
      coordinates: coordinates,
      formatted_address: address,
      city: lowerAddress.includes("rabat")
        ? "Rabat"
        : lowerAddress.includes("marrakech")
          ? "Marrakech"
          : lowerAddress.includes("fes")
            ? "Fès"
            : lowerAddress.includes("tangier")
              ? "Tanger"
              : "Casablanca",
      country: "Maroc",
    }

    console.log("[v0] Geocoding result:", result)
    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] Geocoding error:", error)
    return NextResponse.json({ error: "Failed to geocode address" }, { status: 500 })
  }
}
