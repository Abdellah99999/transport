import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const transporterId = searchParams.get("transporter_id")

        if (!transporterId) {
            return NextResponse.json({ error: "transporter_id is required" }, { status: 400 })
        }

        const manifests = await DatabaseHelpers.getManifestsByTransporter(Number.parseInt(transporterId))
        return NextResponse.json({ manifests })
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch manifests" }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const data = await request.json()
        const manifest = await DatabaseHelpers.createManifest(data)
        return NextResponse.json({ success: true, manifest })
    } catch (error) {
        return NextResponse.json({ error: "Failed to create manifest" }, { status: 500 })
    }
}
