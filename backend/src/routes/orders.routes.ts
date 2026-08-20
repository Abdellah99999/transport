import { Router, Request, Response } from "express"
import { query } from "../db"
import { requireAuth } from "../middlewares/auth"

export const ordersRouter = Router()

// Mock in-memory orders fallback
let mockOrders: any[] = [
  {
    id: 1,
    tracking_code: "TIZ-2026-8801",
    client_id: 14,
    recipient_name: "Hassan Benali",
    recipient_phone: "+212612345678",
    delivery_city: "Casablanca",
    delivery_address: "Maarif, Rue Jura",
    pickup_address: "Boutique Express, Anfa",
    cod_amount: 450.0,
    delivery_fee: 35.0,
    status: "pending",
    confirmation_status: "pending_confirmation",
    confirmation_attempt_count: 0,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    tracking_code: "TIZ-2026-8802",
    client_id: 14,
    recipient_name: "Samira Alami",
    recipient_phone: "+212623456789",
    delivery_city: "Rabat",
    delivery_address: "Agdal, Avenue Fal Ould Oumeir",
    pickup_address: "Boutique Express, Anfa",
    cod_amount: 600.0,
    delivery_fee: 45.0,
    status: "assigned",
    confirmation_status: "confirmed",
    confirmation_attempt_count: 1,
    created_at: new Date().toISOString(),
  },
]

// GET /api/orders
ordersRouter.get("/", async (req: Request, res: Response) => {
  try {
    const { status, client_id, tracking_code } = req.query

    try {
      let sql = "SELECT * FROM orders WHERE 1=1"
      const params: any[] = []

      if (status && status !== "all") {
        params.push(status)
        sql += ` AND status = $${params.length}`
      }
      if (client_id) {
        params.push(client_id)
        sql += ` AND client_id = $${params.length}`
      }
      if (tracking_code) {
        params.push(`%${tracking_code}%`)
        sql += ` AND tracking_code ILIKE $${params.length}`
      }

      sql += " ORDER BY created_at DESC LIMIT 100"
      const dbRes = await query(sql, params)
      if (dbRes.rows && dbRes.rows.length > 0) {
        return res.json({ success: true, count: dbRes.rows.length, orders: dbRes.rows })
      }
    } catch {
      // fallback
    }

    return res.json({ success: true, count: mockOrders.length, orders: mockOrders })
  } catch (error) {
    console.error("[Orders Get Error]:", error)
    return res.status(500).json({ error: "Erreur récupération commandes" })
  }
})

// GET /api/orders/:id
ordersRouter.get("/:id", async (req: Request, res: Response) => {
  const { id } = req.params
  try {
    const dbRes = await query("SELECT * FROM orders WHERE id = $1 OR tracking_code = $1 LIMIT 1", [id])
    if (dbRes.rows && dbRes.rows.length > 0) {
      return res.json({ success: true, order: dbRes.rows[0] })
    }
  } catch {
    // fallback
  }

  const found = mockOrders.find((o) => String(o.id) === id || o.tracking_code === id)
  if (found) {
    return res.json({ success: true, order: found })
  }

  return res.status(404).json({ error: "Commande introuvable" })
})

// POST /api/orders
ordersRouter.post("/", async (req: Request, res: Response) => {
  try {
    const {
      recipient_name,
      recipient_phone,
      delivery_address,
      delivery_city,
      pickup_address,
      cod_amount,
      delivery_fee,
      client_id,
    } = req.body

    if (!recipient_name || !recipient_phone || !delivery_address) {
      return res.status(400).json({ error: "Champs obligatoires manquants" })
    }

    const tracking_code = `TIZ-${Math.floor(100000 + Math.random() * 900000)}`
    const newOrder = {
      id: Date.now(),
      tracking_code,
      client_id: client_id || 14,
      recipient_name,
      recipient_phone,
      delivery_address,
      delivery_city: delivery_city || "Casablanca",
      pickup_address: pickup_address || "Point de retrait principal",
      cod_amount: Number(cod_amount) || 0,
      delivery_fee: Number(delivery_fee) || 35.0,
      status: "pending",
      confirmation_status: "pending_confirmation",
      confirmation_attempt_count: 0,
      created_at: new Date().toISOString(),
    }

    try {
      await query(
        `INSERT INTO orders (tracking_code, client_id, recipient_name, recipient_phone, delivery_address, cod_amount, delivery_fee, status, confirmation_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', 'pending_confirmation')`,
        [tracking_code, newOrder.client_id, recipient_name, recipient_phone, delivery_address, newOrder.cod_amount, newOrder.delivery_fee]
      )
    } catch {
      // in-memory
    }

    mockOrders.unshift(newOrder)
    return res.status(201).json({ success: true, order: newOrder })
  } catch (error) {
    console.error("[Create Order Error]:", error)
    return res.status(500).json({ error: "Erreur création commande" })
  }
})
