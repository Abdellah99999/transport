import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function GET() {
    try {
        const agencies = await DatabaseHelpers.getAgencies()
        return NextResponse.json({ agencies })
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch agencies" }, { status: 500 })
    }
}
