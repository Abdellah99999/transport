import express, { Request, Response } from "express"
import cors from "cors"
import dotenv from "dotenv"
import { authRouter } from "./routes/auth.routes"
import { ordersRouter } from "./routes/orders.routes"
import { confirmationRouter } from "./routes/confirmation.routes"
import { returnsRouter } from "./routes/returns.routes"
import { financeRouter } from "./routes/finance.routes"
import { integrationsRouter } from "./routes/integrations.routes"
import { usersRouter } from "./routes/users.routes"
import { analyticsRouter } from "./routes/analytics.routes"
import { startWebSocketServer } from "./websocket"

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Middlewares
app.use(
  cors({
    origin: [process.env.FRONTEND_URL || "http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Health check
app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "Tizla Delivery Backend API",
    database: "delivery (PostgreSQL 15+)",
    timestamp: new Date().toISOString(),
  })
})

// Routes
app.use("/api/auth", authRouter)
app.use("/api/orders", ordersRouter)
app.use("/api/confirmation", confirmationRouter)
app.use("/api/returns", returnsRouter)
app.use("/api/finance", financeRouter)
app.use("/api/integrations", integrationsRouter)
app.use("/api/users", usersRouter)
app.use("/api/analytics", analyticsRouter)

// Global 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: `Route API introuvable : ${req.method} ${req.originalUrl}` })
})

// Start server
app.listen(PORT, () => {
  console.log(`\n=================================================`)
  console.log(`🚀 Tizla Delivery API Server running on port ${PORT}`)
  console.log(`🌐 Base URL: http://localhost:${PORT}/api`)
  console.log(`📊 Health Check: http://localhost:${PORT}/api/health`)
  console.log(`=================================================\n`)
})

// Serveur WebSocket temps réel (GPS livreurs, statuts commandes, notifications)
startWebSocketServer()
