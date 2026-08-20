import { type NextRequest, NextResponse } from "next/server"
import { getUserFromRequest, hasPermission } from "@/lib/auth/rbac"

// In-memory store for pricing rules with default Moroccan grids
const defaultPricingRules = [
  {
    id: 1,
    name: "Intra-muros (Même ville)",
    origin_zone: "Locale",
    destination_zone: "Locale",
    base_price: 25.0,
    price_per_kg_extra: 3.0,
    weight_threshold_kg: 3.0,
    cod_fee_percent: 1.0,
    express_supplement: 10.0,
    is_active: true,
  },
  {
    id: 2,
    name: "Axe Casa - Rabat (Régional)",
    origin_zone: "Casablanca-Settat",
    destination_zone: "Rabat-Salé-Kénitra",
    base_price: 35.0,
    price_per_kg_extra: 4.0,
    weight_threshold_kg: 3.0,
    cod_fee_percent: 1.5,
    express_supplement: 15.0,
    is_active: true,
  },
  {
    id: 3,
    name: "Inter-Régional (Casa/Rabat ➔ Nord/Fès)",
    origin_zone: "Grand Casablanca",
    destination_zone: "Tanger-Tétouan / Fès-Meknès",
    base_price: 45.0,
    price_per_kg_extra: 5.0,
    weight_threshold_kg: 3.0,
    cod_fee_percent: 1.5,
    express_supplement: 20.0,
    is_active: true,
  },
  {
    id: 4,
    name: "National Longue Distance (Nord ➔ Sud)",
    origin_zone: "Tanger-Tétouan",
    destination_zone: "Souss-Massa (Agadir) / Sud",
    base_price: 60.0,
    price_per_kg_extra: 6.0,
    weight_threshold_kg: 3.0,
    cod_fee_percent: 2.0,
    express_supplement: 25.0,
    is_active: true,
  },
]

let pricingRules = [...defaultPricingRules]

// GET /api/pricing/rules
export async function GET(request: NextRequest) {
  const user = getUserFromRequest(request)
  if (user && !hasPermission(user, "pricing_rules", "read")) {
    return NextResponse.json({ error: "Permission refusée" }, { status: 403 })
  }

  return NextResponse.json({ rules: pricingRules })
}

// POST /api/pricing/rules (Create / Update)
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (user && !hasPermission(user, "pricing_rules", "create")) {
      return NextResponse.json({ error: "Seul le super administrateur peut modifier les grilles tarifaires" }, { status: 403 })
    }

    const body = await request.json()
    const { name, origin_zone, destination_zone, base_price, price_per_kg_extra, cod_fee_percent, express_supplement } = body

    if (!name || base_price === undefined) {
      return NextResponse.json({ error: "Nom et tarif de base requis" }, { status: 400 })
    }

    const newRule = {
      id: Date.now(),
      name,
      origin_zone: origin_zone || "National",
      destination_zone: destination_zone || "National",
      base_price: Number(base_price),
      price_per_kg_extra: Number(price_per_kg_extra) || 4.0,
      weight_threshold_kg: 3.0,
      cod_fee_percent: Number(cod_fee_percent) || 1.5,
      express_supplement: Number(express_supplement) || 15.0,
      is_active: true,
    }

    pricingRules.push(newRule)

    return NextResponse.json({
      success: true,
      rule: newRule,
      message: "Grille tarifaire créée avec succès",
    }, { status: 201 })
  } catch (error) {
    console.error("[Pricing Rules] Error:", error)
    return NextResponse.json({ error: "Erreur enregistrement grille tarifaire" }, { status: 500 })
  }
}
