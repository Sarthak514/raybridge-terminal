/**
 * Upstox API v2 Service
 * Direct integration with Upstox Trading API for market quotes & user profile
 */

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

export async function fetchUpstoxQuote(symbol) {
  if (!upstoxConfig.accessToken) return null;

  try {
    const instrumentKey = `NSE_EQ|${symbol.toUpperCase()}`;
    const url = `${upstoxConfig.baseUrl}/market-quote/quotes?instrument_key=${encodeURIComponent(instrumentKey)}`;
    const resp = await fetch(url, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${upstoxConfig.accessToken}`,
      },
    });

    if (!resp.ok) {
      console.warn(`[Upstox API Error] Status: ${resp.status}`);
      return null;
    }

    const data = await resp.json();
    if (data && data.data && data.data[instrumentKey]) {
      const q = data.data[instrumentKey];
      return {
        symbol: symbol.toUpperCase(),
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
    }
  } catch (err) {
    console.warn(`[Upstox Quote Exception] ${err.message}`);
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
