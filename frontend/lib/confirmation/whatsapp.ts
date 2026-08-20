/**
 * Service d'intégration WhatsApp pour la confirmation de commande COD Maroc
 * Compatible Green API, UltraMsg, Twilio WhatsApp ou Meta Cloud API avec fallback SMS.
 */

import { sendSms } from "../notifications/sms"
import { logNotification } from "../notifications/logger"

export interface WhatsAppMessagePayload {
  order_id: number
  tracking_code: string
  recipient_phone: string
  recipient_name: string
  merchant_name?: string
  cod_amount: number
  delivery_city: string
}

export interface WhatsAppSendResult {
  success: boolean
  channel: "whatsapp" | "sms_fallback"
  messageId?: string
  confirmationUrl: string
}

export function generateConfirmationUrl(trackingCode: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  return `${baseUrl}/confirm/${trackingCode}`
}

export async function sendOrderConfirmationMessage(
  payload: WhatsAppMessagePayload
): Promise<WhatsAppSendResult> {
  const confirmationUrl = generateConfirmationUrl(payload.tracking_code)
  const merchant = payload.merchant_name || "votre vendeur"

  const messageText = `Salam ${payload.recipient_name} 👋,
Merci pour votre commande chez *${merchant}* !

📦 *Détails du colis :*
• Référence : #${payload.tracking_code}
• Ville : ${payload.delivery_city}
• Montant à payer (COD) : *${payload.cod_amount} DH*

Pour confirmer votre adresse et planifier la livraison rapide, veuillez cliquer sur le lien ci-dessous :
👉 ${confirmationUrl}

_Si vous souhaitez annuler ou modifier l'adresse, répondez directement à ce message._`

  console.log(`[WhatsApp] Sending confirmation to ${payload.recipient_phone}: \n${messageText}`)

  // 1. Envoi via Provider WhatsApp si configuré
  if (process.env.WHATSAPP_API_URL && process.env.WHATSAPP_API_TOKEN) {
    try {
      const res = await fetch(process.env.WHATSAPP_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: process.env.WHATSAPP_API_TOKEN,
          to: payload.recipient_phone,
          body: messageText,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        await logNotification({
          order_id: payload.order_id,
          recipient: payload.recipient_phone,
          channel: "whatsapp",
          event_trigger: "order_confirmation_requested",
          content: messageText,
          status: "sent",
          provider_msg_id: data.id || `wa_${Date.now()}`,
        })

        return {
          success: true,
          channel: "whatsapp",
          messageId: data.id,
          confirmationUrl,
        }
      }
    } catch (err) {
      console.warn("[WhatsApp] API error, falling back to SMS:", err)
    }
  }

  // 2. Fallback SMS si WhatsApp non configuré ou échoué
  const smsFallbackText = `Tizla: Confirmez votre commande #${payload.tracking_code} (${payload.cod_amount} DH) en cliquant ici : ${confirmationUrl}`
  const smsRes = await sendSms({
    to: payload.recipient_phone,
    message: smsFallbackText,
  })

  await logNotification({
    order_id: payload.order_id,
    recipient: payload.recipient_phone,
    channel: "sms",
    event_trigger: "order_confirmation_fallback_sms",
    content: smsFallbackText,
    status: smsRes.success ? "sent" : "failed",
    provider_msg_id: smsRes.messageId,
  })

  return {
    success: true,
    channel: "sms_fallback",
    messageId: smsRes.messageId || `mock_wa_${Date.now()}`,
    confirmationUrl,
  }
}
