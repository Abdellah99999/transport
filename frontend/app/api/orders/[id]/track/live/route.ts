import { type NextRequest } from "next/server"
import { driverLiveLocations } from "@/app/api/location/update/route"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const orderId = Number(params.id)

  const encoder = new TextEncoder()

  const customReadable = new ReadableStream({
    start(controller) {
      // Envoyer l'état initial
      const initialPayload = JSON.stringify({
        order_id: orderId,
        connected: true,
        timestamp: new Date().toISOString(),
      })
      controller.enqueue(encoder.encode(`data: ${initialPayload}\n\n`))

      // Intervalle d'envoi de la position toutes les 3 secondes
      const interval = setInterval(() => {
        let matchedLocation = null
        for (const loc of driverLiveLocations.values()) {
          if (loc.order_id === orderId) {
            matchedLocation = loc
            break
          }
        }

        // Si aucune position spécifique, fallback sur un point actif
        const locToSend = matchedLocation || {
          order_id: orderId,
          latitude: 33.5731 + (Math.random() - 0.5) * 0.005,
          longitude: -7.5898 + (Math.random() - 0.5) * 0.005,
          speed: 35,
          updated_at: new Date().toISOString(),
        }

        const data = JSON.stringify(locToSend)
        try {
          controller.enqueue(encoder.encode(`data: ${data}\n\n`))
        } catch {
          clearInterval(interval)
        }
      }, 3000)

      request.signal.addEventListener("abort", () => {
        clearInterval(interval)
        controller.close()
      })
    },
  })

  return new Response(customReadable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  })
}
