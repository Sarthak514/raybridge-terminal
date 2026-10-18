/**
 * Yahoo Finance Live Data Service (Free, No API Key Required)
 * Fetches real-time market data for Indian Equities (.NS), Indices & Commodities
 */
import YahooFinance from "yahoo-finance2";

const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

// In-memory cache to prevent excessive requests & ensure sub-10ms response times
const cache = new Map();
const CACHE_TTL_MS = 20 * 1000; // 20 seconds cache

function getCached(key) {
  const item = cache.get(key);
  if (item && Date.now() - item.timestamp < CACHE_TTL_MS) {
    return item.data;
  }
  return null;
}

function setCache(key, data) {
  cache.set(key, { data, timestamp: Date.now() });
}

export function toYahooSymbol(symbol) {
  if (!symbol) return "RELIANCE.NS";
  const s = symbol.trim().toUpperCase();
  if (s.startsWith("^")) return s;
  if (s.endsWith(".NS") || s.endsWith(".BO")) return s;
  return `${s}.NS`;
}

export async function fetchLiveQuote(symbol) {
  const yfSymbol = toYahooSymbol(symbol);
  const cached = getCached(yfSymbol);
  if (cached) return cached;

  try {
    const q = await yf.quote(yfSymbol, {}, { validateResult: false });
    if (!q || !q.regularMarketPrice) {
      throw new Error(`No live quote data returned for ${yfSymbol}`);
    }

    const result = {
      symbol: symbol.toUpperCase().replace(/\.(NS|BO)$/, ""),
      exchangeSymbol: yfSymbol,
      name: q.shortName || q.longName || symbol,
      currency: q.currency || "INR",
      price: q.regularMarketPrice,
      change: q.regularMarketChange || 0,
      pctChange: q.regularMarketChangePercent || 0,
      prevClose: q.regularMarketPreviousClose || q.regularMarketPrice,
      open: q.regularMarketOpen || q.regularMarketPrice,
      high: q.regularMarketDayHigh || q.regularMarketPrice,
      low: q.regularMarketDayLow || q.regularMarketPrice,
      volume: q.regularMarketVolume || 0,
      mcap: q.marketCap || 0,
      mcapCr: q.marketCap ? Number((q.marketCap / 1e7).toFixed(2)) : 0,
      pe: q.trailingPE || null,
      fiftyTwoWeekHigh: q.fiftyTwoWeekHigh || q.regularMarketPrice,
      fiftyTwoWeekLow: q.fiftyTwoWeekLow || q.regularMarketPrice,
      source: "NSE/BSE (Yahoo Finance Live)",
      isLive: true,
      timestamp: new Date().toISOString(),
    };

    setCache(yfSymbol, result);
    return result;
  } catch (err) {
    console.warn(`[Live Yahoo Fetch Warning] ${yfSymbol}: ${err.message}`);
    return null;
  }
}

export async function fetchLiveIndices() {
  const cacheKey = "MARKET_INDICES";
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const indexSymbols = [
    { key: "NIFTY", symbol: "^NSEI", name: "Nifty 50 Index" },
    { key: "SENSEX", symbol: "^BSESN", name: "BSE Sensex" },
    { key: "BANKNIFTY", symbol: "^NSEBANK", name: "Bank Nifty Index" },
    { key: "INDIAVIX", symbol: "^INDIAVIX", name: "India VIX" },
    { key: "BRENT", symbol: "BZ=F", name: "Brent Crude Oil", unit: "$/bbl" },
    { key: "GOLD", symbol: "GC=F", name: "Gold Comex", unit: "$/oz" },
    { key: "USDINR", symbol: "INR=X", name: "USD / INR Spot", unit: "INR/$" },
  ];

  const results = await Promise.allSettled(
    indexSymbols.map(async (item) => {
      const q = await yf.quote(item.symbol, {}, { validateResult: false });
      return {
        key: item.key,
        symbol: item.symbol,
        name: item.name,
        unit: item.unit || "Points",
        price: q.regularMarketPrice,
        change: q.regularMarketChange || 0,
        pctChange: q.regularMarketChangePercent || 0,
        high: q.regularMarketDayHigh || q.regularMarketPrice,
        low: q.regularMarketDayLow || q.regularMarketPrice,
        prevClose: q.regularMarketPreviousClose || q.regularMarketPrice,
        isLive: true,
      };
    })
  );

  const indices = results
    .filter((r) => r.status === "fulfilled" && r.value && r.value.price)
    .map((r) => r.value);

  if (indices.length > 0) {
    setCache(cacheKey, indices);
  }
  return indices;
}

export async function fetchHistoricalCandles(symbol, range = "1mo", interval = "1d") {
  const yfSymbol = toYahooSymbol(symbol);
  const cacheKey = `CHART_${yfSymbol}_${range}_${interval}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const res = await yf.chart(yfSymbol, { period1: range, interval });
    if (res && res.quotes) {
      const candles = res.quotes
        .filter((c) => c.close != null)
        .map((c) => ({
          date: c.date.toISOString().split("T")[0],
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
        }));
      setCache(cacheKey, candles);
      return candles;
    }
  } catch (err) {
    console.warn(`[Historical Chart Warning] ${yfSymbol}: ${err.message}`);
  }
  return [];
}
