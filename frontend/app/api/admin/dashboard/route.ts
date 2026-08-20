import { NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function GET() {
  try {
    const stats = await DatabaseHelpers.getDashboardStats()
    return NextResponse.json(stats)
  } catch (error) {
    console.error("[v0] Admin dashboard stats error:", error)
    return NextResponse.json({ error: "Failed to load dashboard stats" }, { status: 500 })
  }
}

