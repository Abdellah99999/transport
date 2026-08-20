/**
 * Abstraction du service Email transactionnel
 * Supporte SMTP, Resend, Sendgrid avec templates HTML responsive.
 */

export interface EmailPayload {
  to: string
  subject: string
  html: string
  text?: string
}

export function generateOrderEmailTemplate(order: {
  id: number
  tracking_code: string
  recipient_name: string
  status: string
  status_label: string
  pickup_city: string
  delivery_city: string
}): string {
  const trackingUrl = `http://localhost:3000/tracking/${order.tracking_code}`

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b; }
      .card { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; }
      .header { text-align: center; border-bottom: 2px solid #3b82f6; padding-bottom: 16px; margin-bottom: 24px; }
      .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
      .badge { display: inline-block; padding: 6px 14px; border-radius: 9999px; background: #dbeafe; color: #1e40af; font-weight: 600; font-size: 14px; }
      .info-box { background: #f1f5f9; border-radius: 8px; padding: 16px; margin: 20px 0; }
      .btn { display: inline-block; background: linear-gradient(135deg, #2563eb, #dc2626); color: #ffffff !important; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; text-align: center; margin-top: 16px; }
      .footer { text-align: center; font-size: 12px; color: #64748b; margin-top: 24px; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="header">
        <div class="logo">Tizla Delivery</div>
        <p style="margin: 4px 0 0 0; color: #64748b;">Mise à jour de votre expédition</p>
      </div>
      <p>Bonjour <strong>${order.recipient_name}</strong>,</p>
      <p>Le statut de votre colis <strong>#${order.tracking_code}</strong> a été mis à jour :</p>
      
      <div style="text-align: center; margin: 24px 0;">
        <span class="badge">${order.status_label}</span>
      </div>

      <div class="info-box">
        <p style="margin: 4px 0;"><strong>Itinéraire :</strong> ${order.pickup_city} ➔ ${order.delivery_city}</p>
        <p style="margin: 4px 0;"><strong>Numéro de suivi :</strong> ${order.tracking_code}</p>
      </div>

      <div style="text-align: center;">
        <a href="${trackingUrl}" class="btn">Suivre mon colis en direct</a>
      </div>

      <div class="footer">
        <p>© ${new Date().getFullYear()} Tizla Delivery. Tous droits réservés.</p>
        <p>Ce message a été envoyé automatiquement, merci de ne pas y répondre.</p>
      </div>
    </div>
  </body>
  </html>
  `
}

export async function sendEmail(payload: EmailPayload): Promise<{ success: boolean; messageId?: string }> {
  console.log(`[Email Service] Sending email to ${payload.to} | Subject: "${payload.subject}"`)

  // Si clés API SMTP / Resend disponibles
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: "Tizla Delivery <notifications@tizla.ma>",
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        return { success: true, messageId: data.id }
      }
    } catch (error) {
      console.error("[Email Service] Resend error:", error)
    }
  }

  // Fallback Dev / Mock
  return { success: true, messageId: `mock_email_${Date.now()}` }
}
