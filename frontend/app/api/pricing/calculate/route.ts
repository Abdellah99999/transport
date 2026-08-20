import { type NextRequest, NextResponse } from "next/server"
import { calculateDeliveryFee } from "@/lib/pricing/calculator"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { origin_city, destination_city, weight_kg, package_type, cod_amount, is_express } = body

    if (!origin_city || !destination_city) {
      return NextResponse.json({ error: "Villes de départ et d'arrivée requises" }, { status: 400 })
    }

    const calculation = calculateDeliveryFee({
      origin_city,
      destination_city,
      weight_kg: Number(weight_kg) || 1.0,
      package_type: package_type || "standard",
      cod_amount: cod_amount ? Number(cod_amount) : 0,
      is_express: Boolean(is_express),
    })

    return NextResponse.json({
      success: true,
      pricing: calculation,
    })
  } catch (error) {
    console.error("[Pricing Calculate] Error:", error)
    return NextResponse.json({ error: "Erreur calcul tarif" }, { status: 500 })
  }
}
