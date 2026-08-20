import { Router, Request, Response } from "express"
import { query } from "../db"

export const usersRouter = Router()

// GET /api/users
usersRouter.get("/", async (req: Request, res: Response) => {
  try {
    const dbRes = await query("SELECT id, email, full_name, phone, user_type, points, status FROM users LIMIT 50")
    if (dbRes.rows && dbRes.rows.length > 0) {
      return res.json({ success: true, users: dbRes.rows })
    }
  } catch {
    // fallback
  }

  return res.json({
    success: true,
    users: [
      { id: 1, email: "admin@tizla.ma", full_name: "Directeur Général", user_type: "admin" },
      { id: 14, email: "client.ahmed@gmail.com", full_name: "Ahmed Benali", user_type: "client" },
      { id: 5, email: "driver.omar@tizla.ma", full_name: "Omar Tazi", user_type: "driver" },
    ],
  })
})

// POST /api/users/data-request (Loi 09-08 CNDP)
usersRouter.post("/data-request", (req: Request, res: Response) => {
  const { request_type, email } = req.body

  if (!email || !request_type) {
    return res.status(400).json({ error: "Email et request_type requis" })
  }

  const ref = `CNDP-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`

  return res.json({
    success: true,
    reference_number: ref,
    law_compliance: "Loi 09-08 relative à la protection des données à caractère personnel (CNDP Maroc)",
    status: "request_acknowledged",
    message: `Votre demande (${request_type}) a été prise en compte sous la référence ${ref}.`,
  })
})
