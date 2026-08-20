import { sendSms } from "./sms"
import { sendEmail, generateOrderEmailTemplate } from "./email"

const STATUS_LABELS: Record<string, string> = {
  pending: "En attente de ramassage",
  assigned: "Livreur assigné",
  picked_up: "Colis ramassé par le livreur",
  agency_a_entry: "Réceptionné en agence de départ",
  transit_prep: "Préparé pour le transit",
  inter_agency_transit: "En transit vers la ville de destination",
  agency_b_entry: "Arrivé en agence de distribution",
  delivery_assigned: "Pris en charge pour livraison finale",
  delivering: "En cours de livraison chez vous",
  delivered: "Colis livré avec succès 🎉",
  returned: "Colis retourné",
  cancelled: "Commande annulée",
}

export interface OrderNotificationContext {
  order_id: number
  tracking_code: string
  status: string
  client_name?: string
  client_email?: string
  client_phone?: string
  recipient_name?: string
  recipient_phone?: string
  pickup_city?: string
  delivery_city?: string
  cod_amount?: number
}

export async function triggerOrderStatusNotifications(ctx: OrderNotificationContext) {
  const statusLabel = STATUS_LABELS[ctx.status] || ctx.status
  const trackingUrl = `http://localhost:3000/tracking/${ctx.tracking_code}`

  console.log(`[Notification Trigger] Status change for Order #${ctx.tracking_code} -> ${ctx.status}`)

  const tasks: Promise<any>[] = []

  // 1. Envoi SMS au Destinataire lors des étapes clés
  if (ctx.recipient_phone) {
    let smsMessage = ""

    if (ctx.status === "picked_up") {
      smsMessage = `Tizla Delivery: Votre colis #${ctx.tracking_code} a été expédié par ${ctx.client_name || "l'expéditeur"}. Suivi: ${trackingUrl}`
    } else if (ctx.status === "delivering") {
      const codText = ctx.cod_amount && ctx.cod_amount > 0 ? ` Montant à préparer: ${ctx.cod_amount} DH.` : ""
      smsMessage = `Tizla Delivery: Votre colis #${ctx.tracking_code} est en cours de livraison par notre chauffeur.${codText} Suivi en direct: ${trackingUrl}`
    } else if (ctx.status === "delivered") {
      smsMessage = `Tizla Delivery: Votre colis #${ctx.tracking_code} a été livré. Merci de votre confiance!`
    }

    if (smsMessage) {
      tasks.push(sendSms({ to: ctx.recipient_phone, message: smsMessage }))
    }
  }

  // 2. Envoi Email au Client Expéditeur
  if (ctx.client_email) {
    const html = generateOrderEmailTemplate({
      id: ctx.order_id,
      tracking_code: ctx.tracking_code,
      recipient_name: ctx.recipient_name || "Cher client",
      status: ctx.status,
      status_label: statusLabel,
      pickup_city: ctx.pickup_city || "Départ",
      delivery_city: ctx.delivery_city || "Destination",
    })

    tasks.push(
      sendEmail({
        to: ctx.client_email,
        subject: `Tizla Delivery - Statut de votre envoi #${ctx.tracking_code} : ${statusLabel}`,
        html,
      })
    )
  }

  // Exécution asynchrone non-bloquante
  Promise.allSettled(tasks).catch((err) => {
    console.warn("[Notification Trigger] Non-critical notification error:", err)
  })
}
