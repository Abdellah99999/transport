import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { latitude, longitude } = await request.json()

    if (latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: "Latitude and longitude are required" }, { status: 400 })
    }

    console.log("[v0] Reverse geocoding coordinates:", { latitude, longitude })

    const mockAddresses = [
      "Avenue Mohammed V, Casablanca",
      "Rue Hassan II, Rabat",
      "Boulevard Zerktouni, Casablanca",
      "Avenue des FAR, Rabat",
      "Rue de la Liberté, Casablanca",
      "Avenue Allal Ben Abdellah, Rabat",
      "Boulevard Moulay Youssef, Casablanca",
      "Rue Patrice Lumumba, Rabat",
    ]

    const randomAddress = mockAddresses[Math.floor(Math.random() * mockAddresses.length)]

    // Determine city based on coordinates (rough approximation)
    const isRabat = latitude > 34.0 && latitude < 34.1 && longitude > -6.9 && longitude < -6.8
    const city = isRabat ? "Rabat" : "Casablanca"

    const result = {
      latitude,
      longitude,
      formatted_address: randomAddress,
      street: randomAddress.split(",")[0],
      city: city,
      country: "Maroc",
      postal_code: city === "Rabat" ? "10000" : "20000",
    }

    console.log("[v0] Reverse geocoding result:", result)
    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] Reverse geocoding error:", error)
    return NextResponse.json({ error: "Failed to reverse geocode coordinates" }, { status: 500 })
  }
}
