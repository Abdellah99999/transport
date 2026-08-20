import { Router, Request, Response } from "express"

export const financeRouter = Router()

const mockSettlements = [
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
]

financeRouter.get("/settlements", (req: Request, res: Response) => {
  const totals = {
    total_collected: mockSettlements.reduce((acc, r) => acc + r.total_cod_collected, 0),
    total_fees: mockSettlements.reduce((acc, r) => acc + r.total_delivery_fees, 0),
    total_net: mockSettlements.reduce((acc, r) => acc + r.net_amount_due, 0),
  }

  return res.json({ success: true, totals, settlements: mockSettlements })
})

financeRouter.post("/settlements", (req: Request, res: Response) => {
  const { client_id, client_name, total_cod_collected, total_delivery_fees, bank_rib, payout_cycle } = req.body

  if (!client_id || total_cod_collected === undefined || !bank_rib) {
    return res.status(400).json({ error: "client_id, total_cod_collected et bank_rib requis" })
  }

  if (!/^\d{24}$/.test(String(bank_rib).trim())) {
    return res.status(400).json({ error: "Le RIB bancaire marocain doit comporter exactement 24 chiffres" })
  }

  const collected = Number(total_cod_collected)
  const fees = Number(total_delivery_fees) || 0
  const net = collected - fees

  const newRec = {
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

  mockSettlements.unshift(newRec)
  return res.status(201).json({ success: true, settlement: newRec })
})
