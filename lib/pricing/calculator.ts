/**
 * Moteur de calcul de tarification dynamique Tizla Delivery
 */

export interface PricingInput {
  origin_city: string
  destination_city: string
  weight_kg: number
  package_type?: "standard" | "fragile" | "document" | "valeur" | "lourd"
  cod_amount?: number
  is_express?: boolean
}

export interface PricingResult {
  base_price: number
  weight_fee: number
  distance_tier: "intra_city" | "regional" | "inter_regional" | "national"
  distance_multiplier: number
  special_supplement: number
  cod_handling_fee: number
  express_fee: number
  tax_amount: number // TVA 20%
  total_ht: number
  total_ttc: number
}

// Matrice de classification des trajets
function getDistanceTier(origin: string, destination: string): { tier: "intra_city" | "regional" | "inter_regional" | "national"; multiplier: number } {
  const normO = origin.trim().toLowerCase()
  const normD = destination.trim().toLowerCase()

  if (normO === normD) {
    return { tier: "intra_city", multiplier: 1.0 }
  }

  const axisCasaRabat = ["casablanca", "rabat", "salé", "mohammedia", "kénitra", "temara"]
  const axisNord = ["tanger", "tétouan", "larache", "asilah"]
  const axisCentre = ["fès", "meknès", "marrakech", "agadir"]

  const inCasaRabat = axisCasaRabat.includes(normO) && axisCasaRabat.includes(normD)
  const inNord = axisNord.includes(normO) && axisNord.includes(normD)

  if (inCasaRabat || inNord) {
    return { tier: "regional", multiplier: 1.15 }
  }

  const isCrossNorthSouth =
    (axisNord.includes(normO) && axisCentre.includes(normD)) ||
    (axisCentre.includes(normO) && axisNord.includes(normD))

  if (isCrossNorthSouth) {
    return { tier: "national", multiplier: 1.4 }
  }

  return { tier: "inter_regional", multiplier: 1.25 }
}

export function calculateDeliveryFee(input: PricingInput): PricingResult {
  const BASE_PRICE = 30.0 // 30 DH tarif de base
  const WEIGHT_THRESHOLD = 3.0 // Jusqu'à 3kg inclus
  const PRICE_PER_KG_EXTRA = 4.0 // 4 DH par kg additionnel

  // 1. Calcul du palier de distance
  const { tier, multiplier } = getDistanceTier(input.origin_city, input.destination_city)

  // 2. Frais de surpoids
  const extraWeight = Math.max(0, input.weight_kg - WEIGHT_THRESHOLD)
  const weight_fee = Math.round(extraWeight * PRICE_PER_KG_EXTRA)

  // 3. Suppléments par type de marchandise
  let special_supplement = 0
  if (input.package_type === "fragile") special_supplement += 10.0
  if (input.package_type === "valeur") special_supplement += 20.0
  if (input.package_type === "lourd") special_supplement += 15.0

  // 4. Frais d'encaissement COD (1.5% du montant perçu, min 5 DH)
  let cod_handling_fee = 0
  if (input.cod_amount && input.cod_amount > 0) {
    cod_handling_fee = Math.max(5.0, Math.round(input.cod_amount * 0.015))
  }

  // 5. Option Express (+30% sur la base)
  const express_fee = input.is_express ? 15.0 : 0.0

  // Total HT & TTC
  const subtotal = (BASE_PRICE + weight_fee + special_supplement) * multiplier + cod_handling_fee + express_fee
  const total_ht = Math.round(subtotal * 100) / 100
  const tax_amount = Math.round(total_ht * 0.2 * 100) / 100 // 20% TVA
  const total_ttc = Math.round((total_ht + tax_amount) * 100) / 100

  return {
    base_price: BASE_PRICE,
    weight_fee,
    distance_tier: tier,
    distance_multiplier: multiplier,
    special_supplement,
    cod_handling_fee,
    express_fee,
    tax_amount,
    total_ht,
    total_ttc,
  }
}
