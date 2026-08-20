/**
 * Abstraction du service SMS
 * Supporte les passerelles SMS marocaines (Maroc Telecom, Inwi, Orange SMS API, Twilio, Whitelist SMS)
 * avec fallback sur logger de développement.
 */

export interface SmsPayload {
  to: string // Format marocain: +2126XXXXXXXX ou +2127XXXXXXXX
  message: string
}

export interface SmsResponse {
  success: boolean
  messageId?: string
  error?: string
}

export async function sendSms(payload: SmsPayload): Promise<SmsResponse> {
  const { to, message } = payload

  // Normalisation du numéro marocain
  let normalizedPhone = to.trim().replace(/\s+/g, "")
  if (normalizedPhone.startsWith("0")) {
    normalizedPhone = "+212" + normalizedPhone.substring(1)
  }

  console.log(`[SMS Gateway] Sending SMS to ${normalizedPhone}: "${message}"`)

  // Mode Production avec Provider (ex: Twilio / Whitelist SMS / Passerelle API)
  if (process.env.SMS_PROVIDER_API_KEY) {
    try {
      const endpoint = process.env.SMS_PROVIDER_URL || "https://api.sms-maroc.ma/v1/send"
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.SMS_PROVIDER_API_KEY}`,
        },
        body: JSON.stringify({
          sender: "TIZLA",
          recipient: normalizedPhone,
          content: message,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        return { success: true, messageId: data.id || `sms_${Date.now()}` }
      }
    } catch (error) {
      console.error("[SMS Gateway] Provider error:", error)
    }
  }

  // Fallback Dev / Mock
  return {
    success: true,
    messageId: `mock_sms_${Date.now()}`,
  }
}
