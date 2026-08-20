import { Router, Request, Response } from "express"

export const confirmationRouter = Router()

interface ConfirmationItem {
  order_id: number
  tracking_code: string
  customer_name: string
  customer_phone: string
  delivery_city: string
  delivery_address: string
  package_description: string
  cod_amount: number
  confirmation_status: string
  confirmation_attempt_count: number
  attempts: any[]
  created_at: string
}

const mockQueue: Map<number, ConfirmationItem> = new Map([
  [
    101,
    {
      order_id: 101,
      tracking_code: "TIZ-CONF-001",
      customer_name: "Youssef Bennani",
      customer_phone: "+212612345678",
      delivery_city: "Casablanca",
      delivery_address: "Maarif, Rue Jura",
      package_description: "Montre Homme Luxe + Bracelet",
      cod_amount: 350,
      confirmation_status: "pending_confirmation",
      confirmation_attempt_count: 0,
      attempts: [],
      created_at: new Date().toISOString(),
    },
  ],
  [
    102,
    {
      order_id: 102,
      tracking_code: "TIZ-CONF-002",
      customer_name: "Meryem Alaoui",
      customer_phone: "+212623456789",
      delivery_city: "Rabat",
      delivery_address: "Agdal, Avenue Fal Ould Oumeir",
      package_description: "Robe Caftan Soie",
      cod_amount: 580,
      confirmation_status: "awaiting_confirmation",
      confirmation_attempt_count: 1,
      attempts: [
        {
          id: 1,
          order_id: 102,
          attempted_at: new Date(Date.now() - 3600000).toISOString(),
          result: "unreachable",
          notes: "WhatsApp envoyé",
        },
      ],
      created_at: new Date().toISOString(),
    },
  ],
])

// GET /api/confirmation/queue
confirmationRouter.get("/queue", (req: Request, res: Response) => {
  const items = Array.from(mockQueue.values())
  const stats = {
    total: items.length,
    pending: items.filter((i) => i.confirmation_status === "pending_confirmation").length,
    awaiting_whatsapp: items.filter((i) => i.confirmation_status === "awaiting_confirmation").length,
    to_recall: items.filter((i) => i.confirmation_status === "to_recall").length,
    confirmed: items.filter((i) => i.confirmation_status === "confirmed").length,
    cancelled: items.filter((i) => i.confirmation_status === "cancelled_by_customer").length,
  }

  return res.json({ success: true, stats, queue: items })
})

// POST /api/confirmation/action
confirmationRouter.post("/action", (req: Request, res: Response) => {
  const { order_id, action, notes, recall_time } = req.body

  if (!order_id || !action) {
    return res.status(400).json({ error: "order_id et action requis" })
  }

  const item = mockQueue.get(Number(order_id))
  if (!item) {
    return res.status(404).json({ error: "Commande introuvable dans la file" })
  }

  const now = new Date().toISOString()
  let result = "unreachable"

  if (action === "send_whatsapp") {
    item.confirmation_status = "awaiting_confirmation"
    result = "unreachable"
  } else if (action === "call_unreachable") {
    item.confirmation_attempt_count += 1
    result = "unreachable"
    item.confirmation_status = item.confirmation_attempt_count >= 5 ? "to_recall" : "pending_confirmation"
  } else if (action === "schedule_recall") {
    item.confirmation_attempt_count += 1
    result = "rescheduled"
    item.confirmation_status = "to_recall"
  } else if (action === "confirm") {
    item.confirmation_status = "confirmed"
    result = "confirmed"
  } else if (action === "cancel") {
    item.confirmation_status = "cancelled_by_customer"
    result = "refused"
  }

  const attempt = {
    id: Date.now(),
    order_id: item.order_id,
    attempted_at: now,
    result,
    notes: notes || `Action : ${action}`,
  }

  item.attempts.push(attempt)
  mockQueue.set(Number(order_id), item)

  return res.json({
    success: true,
    order: item,
    attempt_logged: attempt,
    message: `Action '${action}' enregistrée. Statut confirmation: ${item.confirmation_status}`,
  })
})
