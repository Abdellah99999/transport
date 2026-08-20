import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function POST(request: NextRequest) {
  try {
    const { driver_id, is_available, latitude, longitude } = await request.json()

    if (driver_id === undefined) {
      return NextResponse.json({ error: "Driver ID requis" }, { status: 400 })
    }

    // Update driver availability
    try {
      await DatabaseHelpers.setDriverAvailability(driver_id, is_available)
      // Update location if provided
      if (latitude !== undefined && longitude !== undefined) {
        await DatabaseHelpers.updateDriverLocation(driver_id, latitude, longitude)
      }
    } catch (err) {
      const msg = (err as any)?.message || String(err)
      if (msg.includes("Driver not found")) {
        return NextResponse.json({ error: "Driver not found" }, { status: 404 })
      }
      throw err
    }

    return NextResponse.json({
      success: true,
      message: `Statut mis à jour: ${is_available ? "Disponible" : "Indisponible"}`,
    })
  } catch (error) {
    console.error("[v0] Error updating driver availability:", error)
    return NextResponse.json({ error: "Failed to update availability" }, { status: 500 })
  }
}
