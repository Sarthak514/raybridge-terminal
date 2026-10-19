import { config } from "../config/index.js";

// Multi-tier speed layer: Upstash Redis (REST) + ioredis (TCP) + In-Memory Fallback
let upstashClient = null;
let ioRedisClient = null;

// High-performance in-memory cache fallback (active by default if no external Redis configured)
const inMemoryCache = new Map();
const inMemoryExpiry = new Map();

function cleanExpiredKeys() {
  const now = Date.now();
  for (const [key, exp] of inMemoryExpiry.entries()) {
    if (now > exp) {
      inMemoryCache.delete(key);
      inMemoryExpiry.delete(key);
    }
  }
}
const cleanupTimer = setInterval(cleanExpiredKeys, 10000);
if (cleanupTimer && cleanupTimer.unref) cleanupTimer.unref();

/**
 * Initialize Upstash or standard Redis client
 */
async function getRedisClient() {
  // Option 1: Upstash Redis REST Client (Preferred for serverless / firewall-free HTTP)
  if (config.redis.upstashRestUrl && config.redis.upstashRestToken) {
    if (!upstashClient) {
      try {
        const { Redis } = await import("@upstash/redis");
        upstashClient = new Redis({
          url: config.redis.upstashRestUrl,
          token: config.redis.upstashRestToken,
        });
      } catch (e) {
        console.warn("[SpeedLayer] Failed to import @upstash/redis:", e.message);
      }
    }
    if (upstashClient) return { type: "upstash", client: upstashClient };
  }

  // Option 2: ioredis standard TCP connection
  if (config.redis.redisUrl) {
    if (!ioRedisClient) {
      try {
        const { default: Redis } = await import("ioredis");
        ioRedisClient = new Redis(config.redis.redisUrl, {
          maxRetriesPerRequest: 1,
          connectTimeout: 3000,
          lazyConnect: true,
        });
        await ioRedisClient.connect();
      } catch (e) {
        console.warn("[SpeedLayer] Failed to connect via ioredis:", e.message);
      }
    }
    if (ioRedisClient) return { type: "ioredis", client: ioRedisClient };
  }

  // Option 3: In-Memory Speed Layer (Active out of the box)
  return { type: "memory", client: null };
}

/**
 * Diagnostic Health Check for Redis Speed Layer
 */
export async function checkRedisHealth() {
  const provider = await getRedisClient();

  if (provider.type === "upstash") {
    try {
      const start = Date.now();
      await provider.client.ping();
      const latencyMs = Date.now() - start;
      return {
        status: "connected",
        provider: "Upstash Redis (Cloud REST)",
        connected: true,
        latencyMs,
      };
    } catch (err) {
      return {
        status: "error",
        provider: "Upstash Redis",
        connected: false,
        message: err.message,
      };
    }
  }

  if (provider.type === "ioredis") {
    try {
      const start = Date.now();
      await provider.client.ping();
      const latencyMs = Date.now() - start;
      return {
        status: "connected",
        provider: "Self-Hosted Redis (TCP)",
        connected: true,
        latencyMs,
      };
    } catch (err) {
      return {
        status: "error",
        provider: "Self-Hosted Redis",
        connected: false,
        message: err.message,
      };
    }
  }

  return {
    status: "active",
    provider: "In-Memory Speed Layer (Transient Cache)",
    connected: true,
    cachedKeysCount: inMemoryCache.size,
    note: "To connect Upstash Redis, set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in .env",
  };
}

/**
 * Store live price tick in Redis speed layer
 */
export async function setLivePrice(symbol, tickData, ttlSeconds = config.redis.ttlLiveSeconds) {
  const key = `stock:live:${symbol.toUpperCase()}`;
  const payload = JSON.stringify({
    ...tickData,
    cachedAt: new Date().toISOString(),
  });

  const provider = await getRedisClient();

  if (provider.type === "upstash") {
    try {
      await provider.client.set(key, payload, { ex: ttlSeconds });
      return true;
    } catch (e) {
      console.warn("[SpeedLayer] Upstash write failed, using memory:", e.message);
    }
  } else if (provider.type === "ioredis") {
    try {
      await provider.client.set(key, payload, "EX", ttlSeconds);
      return true;
    } catch (e) {
      console.warn("[SpeedLayer] ioredis write failed, using memory:", e.message);
    }
  }

  // Memory fallback
  inMemoryCache.set(key, payload);
  inMemoryExpiry.set(key, Date.now() + ttlSeconds * 1000);
  return true;
}

/**
 * Retrieve live price tick from Redis speed layer
 */
export async function getLivePrice(symbol) {
  const key = `stock:live:${symbol.toUpperCase()}`;
  const provider = await getRedisClient();

  if (provider.type === "upstash") {
    try {
      const val = await provider.client.get(key);
      if (!val) return null;
      return typeof val === "string" ? JSON.parse(val) : val;
    } catch (e) {}
  } else if (provider.type === "ioredis") {
    try {
      const val = await provider.client.get(key);
      if (val) return JSON.parse(val);
    } catch (e) {}
  }

  // Memory fallback
  const exp = inMemoryExpiry.get(key);
  if (exp && Date.now() < exp) {
    const raw = inMemoryCache.get(key);
    return raw ? JSON.parse(raw) : null;
  }
  return null;
}

/**
 * Cache high-frequency market snapshots (e.g. commodities, market indices)
 */
export async function setMarketSnapshot(category, data, ttlSeconds = config.redis.ttlMarketSeconds) {
  const key = `market:snapshot:${category}`;
  const payload = JSON.stringify({
    data,
    cachedAt: new Date().toISOString(),
  });

  const provider = await getRedisClient();
  if (provider.type === "upstash") {
    try {
      await provider.client.set(key, payload, { ex: ttlSeconds });
      return true;
    } catch (e) {}
  } else if (provider.type === "ioredis") {
    try {
      await provider.client.set(key, payload, "EX", ttlSeconds);
      return true;
    } catch (e) {}
  }

  inMemoryCache.set(key, payload);
  inMemoryExpiry.set(key, Date.now() + ttlSeconds * 1000);
  return true;
}

export async function getMarketSnapshot(category) {
  const key = `market:snapshot:${category}`;
  const provider = await getRedisClient();

  if (provider.type === "upstash") {
    try {
      const val = await provider.client.get(key);
      if (!val) return null;
      return typeof val === "string" ? JSON.parse(val) : val;
    } catch (e) {}
  } else if (provider.type === "ioredis") {
    try {
      const val = await provider.client.get(key);
      if (val) return JSON.parse(val);
    } catch (e) {}
  }

  const exp = inMemoryExpiry.get(key);
  if (exp && Date.now() < exp) {
    const raw = inMemoryCache.get(key);
    return raw ? JSON.parse(raw) : null;
  }
  return null;
}
