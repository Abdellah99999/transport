import { type NextRequest, NextResponse } from "next/server"
import { getUserFromRequest, hasPermission } from "@/lib/auth/rbac"
import { MoroccanValidators } from "@/lib/validation/moroccan-formats"

export interface SettlementRecord {
  id: number
  settlement_number: string
  client_id: number
  client_name: string
  total_cod_collected: number
  total_delivery_fees: number
  net_amount_due: number
  payout_cycle: "daily_j1" | "daily_j2" | "weekly" | "monthly"
  bank_rib: string
  status: "pending" | "processing" | "paid"
  payment_reference?: string
  paid_at?: string
  created_at: string
}

// In-memory settlements store
const mockSettlements: SettlementRecord[] = [
  {
    id: 1,
    settlement_number: "REV-2026-0001",
    client_id: 18,
    client_name: "Boutique Express SARL",
    total_cod_collected: 12500.0,
    total_delivery_fees: 1100.0,
    net_amount_due: 11400.0,
    payout_cycle: "daily_j2",
    bank_rib: "011780000012345678901234",
    status: "paid",
    payment_reference: "VIR-ATTIJARI-889921",
    paid_at: new Date(Date.now() - 86400000).toISOString(),
    created_at: new Date(Date.now() - 172800000).toISOString(),
  },
  {
    id: 2,
    settlement_number: "REV-2026-0002",
    client_id: 19,
    client_name: "ECommerce Shop Morocco",
    total_cod_collected: 8900.0,
    total_delivery_fees: 750.0,
    net_amount_due: 8150.0,
    payout_cycle: "weekly",
    bank_rib: "230780000098765432109876",
    status: "processing",
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 3,
    settlement_number: "REV-2026-0003",
    client_id: 14,
    client_name: "Hassan Benali",
    total_cod_collected: 2300.0,
    total_delivery_fees: 210.0,
    net_amount_due: 2090.0,
    payout_cycle: "daily_j1",
    bank_rib: "181780000055443322110099",
    status: "pending",
    created_at: new Date().toISOString(),
  },
]

export async function GET(request: NextRequest) {
  const user = getUserFromRequest(request)
  const { searchParams } = new URL(request.url)
  const clientId = searchParams.get("client_id")
  const status = searchParams.get("status")

  let records = mockSettlements

  if (clientId) {
    records = records.filter((s) => s.client_id === Number(clientId))
  } else if (user && (user.user_type === "client" || user.role === "client")) {
    records = records.filter((s) => s.client_id === user.id)
  }

  if (status && status !== "all") {
    records = records.filter((s) => s.status === status)
  }

  const totals = {
    total_collected: records.reduce((acc, r) => acc + r.total_cod_collected, 0),
    total_fees: records.reduce((acc, r) => acc + r.total_delivery_fees, 0),
    total_net: records.reduce((acc, r) => acc + r.net_amount_due, 0),
    pending_payout: records.filter((r) => r.status !== "paid").reduce((acc, r) => acc + r.net_amount_due, 0),
  }

  return NextResponse.json({
    success: true,
    totals,
    settlements: records,
  })
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (user && !hasPermission(user, "payments", "create")) {
      return NextResponse.json({ error: "Permission refusée" }, { status: 403 })
    }

    const body = await request.json()
    const { client_id, client_name, total_cod_collected, total_delivery_fees, bank_rib, payout_cycle } = body

    if (!client_id || total_cod_collected === undefined || !bank_rib) {
      return NextResponse.json({ error: "client_id, total_cod_collected et bank_rib requis" }, { status: 400 })
    }

    if (!MoroccanValidators.isValidRIB(bank_rib)) {
      return NextResponse.json({ error: "Le RIB bancaire marocain doit comporter 24 chiffres valides" }, { status: 400 })
    }

    const fees = Number(total_delivery_fees) || 0
    const collected = Number(total_cod_collected)
    const net = collected - fees

    const newSettlement: SettlementRecord = {
      id: Date.now(),
      settlement_number: `REV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      client_id: Number(client_id),
      client_name: client_name || "Client",
      total_cod_collected: collected,
      total_delivery_fees: fees,
      net_amount_due: net,
      payout_cycle: payout_cycle || "daily_j2",
      bank_rib,
      status: "pending",
      created_at: new Date().toISOString(),
    }

    mockSettlements.unshift(newSettlement)

    return NextResponse.json(
      {
        success: true,
        settlement: newSettlement,
        message: `Bordereau de reversement #${newSettlement.settlement_number} créé avec succès.`,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("[Settlements] Error:", error)
    return NextResponse.json({ error: "Erreur création reversement" }, { status: 500 })
  }
}
