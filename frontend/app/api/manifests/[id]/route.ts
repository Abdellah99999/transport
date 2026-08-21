import { type NextRequest, NextResponse } from "next/server"
import { DatabaseHelpers } from "@service/database"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manifest = await DatabaseHelpers.getManifestById(Number(params.id))
    if (!manifest) {
      return NextResponse.json({ error: "Manifeste introuvable" }, { status: 404 })
    }
    return NextResponse.json({ manifest })
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch manifest" }, { status: 500 })
  }
}

// Fait progresser un manifeste dans son cycle de vie : pending -> in_transit -> completed.
// C'est la pièce qui manquait entièrement : sans cet endpoint, un manifeste créé restait
// bloqué en "pending" pour toujours et ses colis en "transit_prep" indéfiniment.
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manifestId = Number(params.id)
    if (Number.isNaN(manifestId)) {
      return NextResponse.json({ error: "ID de manifeste invalide" }, { status: 400 })
    }

    const { action } = await request.json()

    if (action === "depart") {
      await DatabaseHelpers.departManifest(manifestId)
    } else if (action === "arrive") {
      await DatabaseHelpers.arriveManifest(manifestId)
    } else {
      return NextResponse.json(
        { error: "Action invalide. Utilisez 'depart' ou 'arrive'." },
        { status: 400 }
      )
    }

    const manifest = await DatabaseHelpers.getManifestById(manifestId)
    return NextResponse.json({ success: true, manifest })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Échec de la mise à jour du manifeste" }, { status: 400 })
  }
}
