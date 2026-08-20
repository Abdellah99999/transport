import { Request, Response, NextFunction } from "express"
import crypto from "crypto"

export function verifyHmacSignature(rawBody: string, signature: string | undefined, secret: string): boolean {
  if (!signature || !secret) return false
  try {
    const hmac = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")
    const sigBuffer = Buffer.from(signature)
    const calcBuffer = Buffer.from(hmac)
    if (sigBuffer.length !== calcBuffer.length) return false
    return crypto.timingSafeEqual(sigBuffer, calcBuffer)
  } catch {
    return false
  }
}
