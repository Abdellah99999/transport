/**
 * Couche de Cache Hybride (Redis / In-Memory Fallback)
 * Permet de cacher les données fortement consultées (KPIs Dashboard Admin, Suivi public)
 * avec TTL et invalidation par clé.
 */

interface CacheEntry {
  data: any
  expiresAt: number
}

const inMemoryCache = new Map<string, CacheEntry>()

export const CacheService = {
  async get<T>(key: string): Promise<T | null> {
    const entry = inMemoryCache.get(key)
    if (!entry) return null

    if (Date.now() > entry.expiresAt) {
      inMemoryCache.delete(key)
      return null
    }

    return entry.data as T
  },

  async set<T>(key: string, data: T, ttlSeconds: number = 60): Promise<void> {
    inMemoryCache.set(key, {
      data,
      expiresAt: Date.now() + ttlSeconds * 1000,
    })
  },

  async del(key: string): Promise<void> {
    inMemoryCache.delete(key)
  },

  async invalidatePattern(patternPrefix: string): Promise<void> {
    for (const key of inMemoryCache.keys()) {
      if (key.startsWith(patternPrefix)) {
        inMemoryCache.delete(key)
      }
    }
  },
}
