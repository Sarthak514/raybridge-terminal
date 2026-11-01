import fs from 'node:fs';
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Auto-load .env file if available
try {
  if (typeof process.loadEnvFile === 'function') {
    const envFile = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envFile)) {
      process.loadEnvFile(envFile);
    }
  }
} catch (e) {
  // ignore
}


export const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 8080),
  host: process.env.HOST || "0.0.0.0",
  corsOrigin: process.env.CORS_ORIGIN || "*",
  serveStatic: process.env.SERVE_STATIC !== "false",
  frontendPath: path.resolve(__dirname, "../../../frontend"),
  apiVersion: "v19.0",

  // TimescaleDB / PostgreSQL Core Engine Configuration
  databaseUrl: process.env.DATABASE_URL || "",
  timescale: {
    host: process.env.TIMESCALE_HOST || "127.0.0.1",
    port: Number(process.env.TIMESCALE_PORT || 5432),
    user: process.env.TIMESCALE_USER || "postgres",
    password: process.env.TIMESCALE_PASSWORD || "postgres",
    database: process.env.TIMESCALE_DB || "raybridge_terminal",
    ssl: process.env.TIMESCALE_SSL === "true" ? { rejectUnauthorized: false } : false,
    maxConnections: Number(process.env.TIMESCALE_MAX_CONN || 20),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  },

  // Speed Layer: Upstash Redis (REST) & Self-Hosted Redis
  redis: {
    upstashRestUrl: process.env.UPSTASH_REDIS_REST_URL || "",
    upstashRestToken: process.env.UPSTASH_REDIS_REST_TOKEN || "",
    redisUrl: process.env.REDIS_URL || "",
    ttlLiveSeconds: Number(process.env.CACHE_TTL_LIVE_SECONDS || 60),
    ttlMarketSeconds: Number(process.env.CACHE_TTL_MARKET_SECONDS || 30),
    ttlSessionSeconds: Number(process.env.CACHE_TTL_SESSION_SECONDS || 86400),
  },
};
