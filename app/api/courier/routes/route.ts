import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

// GET /api/courier/routes - Get available routes
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const courierId = searchParams.get("courier_id")
    const status = searchParams.get("status")

    if (courierId) {
      const manifests = await DatabaseHelpers.getManifestsByTransporter(Number.parseInt(courierId))
      return NextResponse.json({ routes: manifests })
    }

    const manifests = await DatabaseHelpers.getManifests()
    return NextResponse.json({ routes: manifests })
  } catch (error) {
    console.error("[Courier Routes] Error fetching routes:", error)
    return NextResponse.json({ error: "Failed to fetch routes" }, { status: 500 })
  }
}

// POST /api/courier/routes - Accept a route
export async function POST(request: NextRequest) {
  try {
    const { routeId, courierId } = await request.json()

    // TODO: Assign route to courier
    return NextResponse.json({ route: { id: routeId, courier_id: courierId } }, { status: 201 })
  } catch (error) {
    console.error("[Courier Routes] Error accepting route:", error)
    return NextResponse.json({ error: "Failed to accept route" }, { status: 500 })
  }
}
