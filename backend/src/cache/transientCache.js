/**
 * Real-Time Transient Layer (In-Memory Cache)
 * Stores current-day live market prices and immediate text sentiment scores
 * with a strict 60-second Time-To-Live (TTL).
 */
export class TransientCache {
  constructor(defaultTtlSeconds = 60) {
    this.defaultTtl = defaultTtlSeconds;
    this.cache = new Map();
  }

  set(key, value, ttlSeconds = this.defaultTtl) {
    const k = String(key).trim().toUpperCase();
    const expiresAt = Date.now() + (ttlSeconds * 1000);
    this.cache.set(k, {
      value,
      expiresAt,
      createdAt: Date.now(),
      ttlSeconds,
    });
    return value;
  }

  get(key) {
    const k = String(key).trim().toUpperCase();
    const item = this.cache.get(k);
    if (!item) return null;

    if (Date.now() > item.expiresAt) {
      this.cache.delete(k);
      return null;
    }

    const remainingTtl = Math.max(0, Math.ceil((item.expiresAt - Date.now()) / 1000));
    return {
      ...item.value,
      _cacheMetadata: {
        isFresh: true,
        ttlRemainingSeconds: remainingTtl,
        cachedAt: new Date(item.createdAt).toISOString(),
        expiresAt: new Date(item.expiresAt).toISOString(),
      },
    };
  }

  has(key) {
    return this.get(key) !== null;
  }

  delete(key) {
    const k = String(key).trim().toUpperCase();
    return this.cache.delete(k);
  }

  clear() {
    this.cache.clear();
  }

  getStats() {
    let active = 0;
    let expired = 0;
    const now = Date.now();
    for (const [k, v] of this.cache.entries()) {
      if (now > v.expiresAt) {
        expired++;
      } else {
        active++;
      }
    }
    return {
      totalKeys: this.cache.size,
      activeKeys: active,
      expiredKeys: expired,
      defaultTtlSeconds: this.defaultTtl,
    };
  }
}

export const transientCache = new TransientCache(60);
export default transientCache;
