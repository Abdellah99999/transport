import { type NextRequest, NextResponse } from "next/server"

interface RateLimitRecord {
  count: number
  resetTime: number
}

// In-memory store for rate limiting
const ipRateLimitStore = new Map<string, RateLimitRecord>()

// Clean up expired entries every 10 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now()
    for (const [key, record] of ipRateLimitStore.entries()) {
      if (record.resetTime < now) {
        ipRateLimitStore.delete(key)
      }
    }
  }, 10 * 60 * 1000)
}

export function checkRateLimit(
  request: NextRequest,
  options: { maxRequests?: number; windowMs?: number; keyPrefix?: string } = {}
): { isAllowed: boolean; limit: number; remaining: number; resetTime: number; response?: NextResponse } {
  const maxRequests = options.maxRequests || 5 // 5 essais max
  const windowMs = options.windowMs || 15 * 60 * 1000 // 15 minutes
  const prefix = options.keyPrefix || "auth"

  // Extraction IP sécurisée
  const forwardedFor = request.headers.get("x-forwarded-for")
  const realIp = request.headers.get("x-real-ip")
  const ip = (forwardedFor ? forwardedFor.split(",")[0].trim() : realIp) || "127.0.0.1"
  const key = `${prefix}:${ip}`

  const now = Date.now()
  const currentRecord = ipRateLimitStore.get(key)

  if (!currentRecord || currentRecord.resetTime < now) {
    // Initialiser une nouvelle fenêtre
    const newRecord: RateLimitRecord = {
      count: 1,
      resetTime: now + windowMs,
    }
    ipRateLimitStore.set(key, newRecord)

    return {
      isAllowed: true,
      limit: maxRequests,
      remaining: maxRequests - 1,
      resetTime: newRecord.resetTime,
    }
  }

  if (currentRecord.count >= maxRequests) {
    const retryAfterSeconds = Math.ceil((currentRecord.resetTime - now) / 1000)
    const errorResponse = NextResponse.json(
      {
        error: "Trop de tentatives de connexion. Veuillez réessayer plus tard.",
        retryAfter: retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
          "X-RateLimit-Limit": String(maxRequests),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(currentRecord.resetTime / 1000)),
        },
      }
    )

    return {
      isAllowed: false,
      limit: maxRequests,
      remaining: 0,
      resetTime: currentRecord.resetTime,
      response: errorResponse,
    }
  }

  currentRecord.count += 1
  return {
    isAllowed: true,
    limit: maxRequests,
    remaining: maxRequests - currentRecord.count,
    resetTime: currentRecord.resetTime,
  }
}
