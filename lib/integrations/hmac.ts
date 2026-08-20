import crypto from "crypto"

/**
 * Vérification cryptographique des signatures HMAC-SHA256 pour Webhooks e-commerce
 * (Shopify, WooCommerce, PrestaShop, Custom Tizla)
 */
export function verifyHmacSignature(
  rawBody: string,
  signature: string | null | undefined,
  secret: string,
  format: "hex" | "base64" = "hex"
): boolean {
  if (!signature || !secret) return false

  try {
    const hmac = crypto.createHmac("sha256", secret)
    hmac.update(rawBody, "utf8")
    const calculatedSignature = hmac.digest(format)

    // Comparaison en temps constant pour éviter les attaques temporelles
    const sigBuffer = Buffer.from(signature)
    const calcBuffer = Buffer.from(calculatedSignature)

    if (sigBuffer.length !== calcBuffer.length) {
      // Pour WooCommerce ou Shopify qui peuvent envoyer un préfixe type sha256=
      if (signature.startsWith("sha256=")) {
        const cleanSig = signature.substring(7)
        const cleanBuffer = Buffer.from(cleanSig)
        if (cleanBuffer.length === calcBuffer.length) {
          return crypto.timingSafeEqual(cleanBuffer, calcBuffer)
        }
      }
      return false
    }

    return crypto.timingSafeEqual(sigBuffer, calcBuffer)
  } catch (err) {
    console.error("[HMAC Verification] Error:", err)
    return false
  }
}
