import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { origin, destination, waypoints = [] } = await request.json()

    if (!origin || !destination) {
      return NextResponse.json({ error: "Origin and destination are required" }, { status: 400 })
    }

    console.log("[v0] Calculating route from", origin, "to", destination)

    const mockSteps = [
      {
        instruction: "Dirigez-vous vers le nord sur Rue Mohammed V",
        distance: { value: 500, text: "500 m" },
        duration: { value: 120, text: "2 min" },
        start_location: origin,
        end_location: { latitude: origin.latitude + 0.005, longitude: origin.longitude },
        maneuver: "straight",
      },
      {
        instruction: "Tournez à droite sur Avenue Hassan II",
        distance: { value: 800, text: "800 m" },
        duration: { value: 180, text: "3 min" },
        start_location: { latitude: origin.latitude + 0.005, longitude: origin.longitude },
        end_location: { latitude: origin.latitude + 0.005, longitude: origin.longitude + 0.008 },
        maneuver: "turn-right",
      },
      {
        instruction: "Continuez tout droit pendant 2.1 km",
        distance: { value: 2100, text: "2.1 km" },
        duration: { value: 300, text: "5 min" },
        start_location: { latitude: origin.latitude + 0.005, longitude: origin.longitude + 0.008 },
        end_location: { latitude: origin.latitude + 0.015, longitude: origin.longitude + 0.008 },
        maneuver: "straight",
      },
      {
        instruction: "Tournez à gauche sur Boulevard Zerktouni",
        distance: { value: 600, text: "600 m" },
        duration: { value: 150, text: "2 min 30 s" },
        start_location: { latitude: origin.latitude + 0.015, longitude: origin.longitude + 0.008 },
        end_location: { latitude: origin.latitude + 0.015, longitude: destination.longitude },
        maneuver: "turn-left",
      },
      {
        instruction: "Arrivée à destination sur votre droite",
        distance: { value: 200, text: "200 m" },
        duration: { value: 60, text: "1 min" },
        start_location: { latitude: origin.latitude + 0.015, longitude: destination.longitude },
        end_location: destination,
        maneuver: "turn-right",
      },
    ]

    const totalDistance = mockSteps.reduce((sum, step) => sum + step.distance.value, 0)
    const totalDuration = mockSteps.reduce((sum, step) => sum + step.duration.value, 0)

    const route = {
      distance: {
        value: totalDistance,
        text: totalDistance > 1000 ? `${(totalDistance / 1000).toFixed(1)} km` : `${totalDistance} m`,
      },
      duration: {
        value: totalDuration,
        text:
          totalDuration > 3600
            ? `${Math.floor(totalDuration / 3600)}h ${Math.floor((totalDuration % 3600) / 60)}min`
            : `${Math.floor(totalDuration / 60)} min`,
      },
      steps: mockSteps,
      overview_polyline: "mock_polyline_data",
      bounds: {
        northeast: {
          latitude: Math.max(origin.latitude, destination.latitude) + 0.01,
          longitude: Math.max(origin.longitude, destination.longitude) + 0.01,
        },
        southwest: {
          latitude: Math.min(origin.latitude, destination.latitude) - 0.01,
          longitude: Math.min(origin.longitude, destination.longitude) - 0.01,
        },
      },
    }

    console.log("[v0] Route calculated:", route)
    return NextResponse.json(route)
  } catch (error) {
    console.error("[v0] Error calculating route:", error)
    return NextResponse.json({ error: "Failed to calculate route" }, { status: 500 })
  }
}
