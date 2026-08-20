import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

// GET /api/agency/packages - Get packages for agency
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const agencyId = searchParams.get("agency_id")
    const mode = searchParams.get("mode") // "entry" or "exit"

    if (!agencyId) {
      return NextResponse.json({ error: "Agency ID required" }, { status: 400 })
    }

    // TODO: Fetch packages from database
    const packages = await DatabaseHelpers.getOrdersByAgency(Number.parseInt(agencyId))

    return NextResponse.json({ packages })
  } catch (error) {
    console.error("[Agency Packages] Error fetching packages:", error)
    return NextResponse.json({ error: "Failed to fetch packages" }, { status: 500 })
  }
}

// POST /api/agency/packages/scan - Scan a package
export async function POST(request: NextRequest) {
  try {
    const { tracking_code, mode, agencyId } = await request.json()

    if (!tracking_code || !mode) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // TODO: Update package scan record
    const result = {
      success: true,
      tracking_code,
      mode,
      scanned_at: new Date().toISOString(),
      message: `Package ${tracking_code} scanned in ${mode} mode`
    }

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error("[Agency Packages] Error scanning package:", error)
    return NextResponse.json({ error: "Failed to scan package" }, { status: 500 })
  }
}
