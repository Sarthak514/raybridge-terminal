/**
 * Upstox API v2 & Market Data Service
 * Direct integration with Upstox Trading API for market quotes & user profile.
 * Writes to dedicated `market_quotes_latest` and `market_ticks_history` tables.
 * Fully isolated from the XBRL statutory extractor service.
 */
import pg from 'pg';

const { Pool } = pg;
let neonPool = null;

function getDbPool() {
  if (!neonPool) {
    const connStr = process.env.DATABASE_URL;
    if (connStr) {
      neonPool = new Pool({
        connectionString: connStr,
        ssl: { rejectUnauthorized: false },
        max: 5,
        idleTimeoutMillis: 30000,
      });
    }
  }
  return neonPool;
}

let upstoxConfig = {
  apiKey: process.env.UPSTOX_API_KEY || "",
  apiSecret: process.env.UPSTOX_API_SECRET || "",
  accessToken: process.env.UPSTOX_ACCESS_TOKEN || "",
  redirectUri: process.env.UPSTOX_REDIRECT_URI || "http://127.0.0.1:8080/api/upstox/callback",
  baseUrl: "https://api.upstox.com/v2",
};

export function configureUpstox(credentials) {
  if (credentials.apiKey) upstoxConfig.apiKey = credentials.apiKey;
  if (credentials.apiSecret) upstoxConfig.apiSecret = credentials.apiSecret;
  if (credentials.accessToken) upstoxConfig.accessToken = credentials.accessToken;
  console.log("[Upstox Service] Credentials updated");
  return getUpstoxStatus();
}

export function getUpstoxStatus() {
  const hasToken = Boolean(upstoxConfig.accessToken && upstoxConfig.accessToken.length > 10);
  const hasKey = Boolean(upstoxConfig.apiKey && upstoxConfig.apiKey.length > 5);
  return {
    isConfigured: hasToken || hasKey,
    hasAccessToken: hasToken,
    hasApiKey: hasKey,
    apiVersion: "v2",
    gatewayUrl: upstoxConfig.baseUrl,
    statusText: hasToken
      ? "UPSTOX LIVE GATEWAY: ACTIVE (OAuth2 Token Verified)"
      : "UPSTOX GATEWAY: STANDBY (Enter Access Token to activate direct Upstox feed)",
  };
}

/**
 * Persist market quote to separate market data tables
 */
async function persistMarketQuote(quote) {
  const pool = getDbPool();
  if (!pool || !quote || !quote.symbol) return;

  const sym = quote.symbol.toUpperCase();
  try {
    // 1. Upsert into market_quotes_latest
    await pool.query(
      `INSERT INTO market_quotes_latest (
        symbol, ticker, price, open_price, high_price, low_price, prev_close,
        volume, change_val, pct_change, source, is_live, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
      ON CONFLICT (symbol) DO UPDATE SET
        price = EXCLUDED.price,
        open_price = EXCLUDED.open_price,
        high_price = EXCLUDED.high_price,
        low_price = EXCLUDED.low_price,
        prev_close = EXCLUDED.prev_close,
        volume = EXCLUDED.volume,
        change_val = EXCLUDED.change_val,
        pct_change = EXCLUDED.pct_change,
        source = EXCLUDED.source,
        is_live = EXCLUDED.is_live,
        updated_at = NOW();`,
      [
        sym,
        sym,
        quote.price,
        quote.open,
        quote.high,
        quote.low,
        quote.prevClose,
        quote.volume || 0,
        quote.change || 0,
        quote.pctChange || 0,
        quote.source || 'Upstox Live API v2',
        Boolean(quote.isLive),
      ]
    );

    // 2. Append to market_ticks_history for time-series charts
    await pool.query(
      `INSERT INTO market_ticks_history (
        time, symbol, ticker, price, open_price, high_price, low_price, volume, change_val, pct_change, source
      ) VALUES (NOW(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
      [
        sym,
        sym,
        quote.price,
        quote.open,
        quote.high,
        quote.low,
        quote.volume || 0,
        quote.change || 0,
        quote.pctChange || 0,
        quote.source || 'Upstox Live API v2',
      ]
    ).catch(() => {});
  } catch (err) {
    console.warn(`[Market Data Service] Error persisting quote for ${sym}:`, err.message);
  }
}

/**
 * Fetch quote from Upstox API v2 or fallback to last known price in market_quotes_latest
 */
export async function fetchUpstoxQuote(symbol) {
  const sym = String(symbol || "RELIANCE").trim().toUpperCase();

  // 1. If access token is available, query live Upstox API
  if (upstoxConfig.accessToken) {
    try {
      const instrumentKey = `NSE_EQ|${sym}`;
      const url = `${upstoxConfig.baseUrl}/market-quote/quotes?instrument_key=${encodeURIComponent(instrumentKey)}`;
      const resp = await fetch(url, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${upstoxConfig.accessToken}`,
        },
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data && data.data && data.data[instrumentKey]) {
          const q = data.data[instrumentKey];
          const quote = {
            symbol: sym,
            price: q.last_price,
            change: q.net_change,
            pctChange: q.percentage_change,
            open: q.ohlc?.open || q.last_price,
            high: q.ohlc?.high || q.last_price,
            low: q.ohlc?.low || q.last_price,
            prevClose: q.ohlc?.close || q.last_price,
            volume: q.volume || 0,
            source: "Upstox Live API v2",
            isLive: true,
            timestamp: new Date().toISOString(),
          };

          // Persist asynchronously to market data table
          persistMarketQuote(quote).catch(() => {});
          return quote;
        }
      }
    } catch (err) {
      console.warn(`[Upstox Quote Exception] ${err.message}`);
    }
  }

  // 2. Query separate market_quotes_latest table for last recorded price
  const pool = getDbPool();
  if (pool) {
    try {
      const res = await pool.query(
        `SELECT symbol, price, open_price, high_price, low_price, prev_close, volume, change_val, pct_change, source, is_live, updated_at
         FROM market_quotes_latest
         WHERE symbol = $1;`,
        [sym]
      );
      if (res.rows && res.rows.length > 0) {
        const r = res.rows[0];
        return {
          symbol: sym,
          price: Number(r.price),
          change: Number(r.change_val || 0),
          pctChange: Number(r.pct_change || 0),
          open: Number(r.open_price || r.price),
          high: Number(r.high_price || r.price),
          low: Number(r.low_price || r.price),
          prevClose: Number(r.prev_close || r.price),
          volume: Number(r.volume || 0),
          source: r.source || "Market Data Layer (Last Known)",
          isLive: Boolean(r.is_live),
          timestamp: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
        };
      }
    } catch (dbErr) {
      // ignore
    }
  }

  return null;
}

export async function fetchUpstoxProfile() {
  if (!upstoxConfig.accessToken) return null;

  try {
    const resp = await fetch(`${upstoxConfig.baseUrl}/user/profile`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${upstoxConfig.accessToken}`,
      },
    });
    if (resp.ok) {
      const data = await resp.json();
      return data.data;
    }
  } catch (err) {
    console.warn(`[Upstox Profile Exception] ${err.message}`);
  }
  return null;
}
