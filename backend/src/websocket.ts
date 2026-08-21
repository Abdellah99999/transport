import { WebSocketServer, WebSocket } from "ws"
import jwt from "jsonwebtoken"
import type { IncomingMessage } from "http"

const ACCESS_TOKEN_SECRET = process.env.JWT_SECRET || "tizla_super_secret_access_jwt_key_2026_morocco"
const WS_PORT = Number(process.env.WS_PORT || 3001)

function extractCookie(request: IncomingMessage, name: string): string | null {
  const header = request.headers.cookie
  if (!header) return null
  const match = header
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : null
}

export function startWebSocketServer() {
  const wss = new WebSocketServer({ port: WS_PORT })

  // Connexions actives, avec l'identité vérifiée de chaque utilisateur.
  // Pas encore de scoping par canal (agence/commande) : tout message reçu est
  // relayé à tous les autres clients connectés. Suffisant pour un MVP,
  // mais à faire évoluer vers des canaux ciblés avant la mise en prod à l'échelle
  // (sinon un livreur reçoit les mises à jour GPS de tous les autres livreurs).
  const clients = new Map<WebSocket, { userId: number; role: string }>()

  wss.on("connection", (socket, request) => {
    const token = extractCookie(request, "access_token")

    if (!token) {
      socket.close(4001, "Non authentifié")
      return
    }

    let payload: any
    try {
      payload = jwt.verify(token, ACCESS_TOKEN_SECRET)
    } catch {
      socket.close(4001, "Session invalide ou expirée")
      return
    }

    clients.set(socket, { userId: payload.id, role: payload.role || payload.user_type })

    socket.on("message", (raw) => {
      // Relaie le message brut à tous les autres clients connectés
      for (const [client] of clients) {
        if (client !== socket && client.readyState === WebSocket.OPEN) {
          client.send(raw.toString())
        }
      }
    })

    socket.on("close", () => clients.delete(socket))
    socket.on("error", () => clients.delete(socket))
  })

  console.log(`\n📡 WebSocket temps réel démarré sur ws://localhost:${WS_PORT}\n`)
  return wss
}
