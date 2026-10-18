/**
 * Unified Market Data Gateway
 * Orchestrates Upstox API v2 and free Yahoo Finance live feeds
 * Ensures NO hardcoded or misleading data is ever presented
 */
import { fetchLiveQuote, fetchLiveIndices, fetchHistoricalCandles } from "./yahooFinanceService.js";
import { fetchUpstoxQuote, getUpstoxStatus } from "./upstoxService.js";

export async function getUnifiedQuote(symbol) {
  const sym = (symbol || "RELIANCE").trim().toUpperCase();

  // 1. Try Upstox API if configured
  const upstoxStatus = getUpstoxStatus();
  if (upstoxStatus.hasAccessToken) {
    const upstoxQuote = await fetchUpstoxQuote(sym);
    if (upstoxQuote) return upstoxQuote;
  }

  // 2. Fetch from free real-time live market feed (Yahoo Finance NSE)
  const liveQuote = await fetchLiveQuote(sym);
  if (liveQuote) return liveQuote;

  // 3. If offline or unavailable, return transparent diagnostic object
  return {
    symbol: sym,
    name: `${sym} (NSE Equities Listing)`,
    price: null,
    change: 0,
    pctChange: 0,
    isLive: false,
    source: "Exchange Gateway (Network Offline)",
    note: "Live quote unavailable. Check internet connection or Upstox credentials.",
    timestamp: new Date().toISOString(),
  };
}

export async function getUnifiedIndices() {
  return fetchLiveIndices();
}

export async function getHistoricalData(symbol, range, interval) {
  return fetchHistoricalCandles(symbol, range, interval);
}
