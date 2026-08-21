import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const transporterId = searchParams.get("transporter_id")
        const originAgencyId = searchParams.get("origin_agency_id")
        const destinationAgencyId = searchParams.get("destination_agency_id")
        const status = searchParams.get("status")

        if (transporterId) {
            const manifests = await DatabaseHelpers.getManifestsByTransporter(Number.parseInt(transporterId))
            return NextResponse.json({ manifests })
        }

        if (originAgencyId || destinationAgencyId || status) {
            const manifests = await DatabaseHelpers.findManifests({
                originAgencyId: originAgencyId ? Number.parseInt(originAgencyId) : undefined,
                destinationAgencyId: destinationAgencyId ? Number.parseInt(destinationAgencyId) : undefined,
                status: status || undefined,
            })
            return NextResponse.json({ manifests })
        }

        return NextResponse.json({ error: "transporter_id, origin_agency_id, destination_agency_id ou status requis" }, { status: 400 })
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
