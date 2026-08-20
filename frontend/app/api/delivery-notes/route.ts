import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const clientId = searchParams.get("client_id")

        if (!clientId) {
            return NextResponse.json({ error: "Client ID is required" }, { status: 400 })
        }

        const deliveryNotes = await DatabaseHelpers.getDeliveryNotesByClientId(Number.parseInt(clientId))

        return NextResponse.json({ delivery_notes: deliveryNotes })
    } catch (error) {
        console.error("[v0] Error fetching delivery notes:", error)
        return NextResponse.json({ error: "Failed to fetch delivery notes" }, { status: 500 })
    }
}
