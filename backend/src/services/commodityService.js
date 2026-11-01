/**
 * Commodity & FX Pricing Service
 * Live commodity prices require a premium feed (MCX, Bloomberg, Reuters).
 * Yahoo Finance has been removed as the sole data source.
 * This module returns offline-flagged stubs; wire a real feed (e.g. Upstox
 * Commodity, MCX WebSocket, or a dedicated commodity API) to replace them.
 */

// Commodity catalogue metadata — prices will populate when a live feed is wired
const COMMODITY_META = {
  crude:    { symbol: "BZ=F",     name: "Brent Crude Oil",          unit: "$/bbl",            cat: "ENERGY",       dec: 2 },
  wti:      { symbol: "CL=F",     name: "WTI Crude Oil",            unit: "$/bbl",            cat: "ENERGY",       dec: 2 },
  natgas:   { symbol: "NG=F",     name: "Henry Hub Natural Gas",    unit: "$/MMBtu",          cat: "ENERGY",       dec: 3 },
  gold:     { symbol: "GC=F",     name: "Gold Comex Futures",       unit: "$/oz",             cat: "PRECIOUS",     dec: 2 },
  silver:   { symbol: "SI=F",     name: "Silver Comex Futures",     unit: "$/oz",             cat: "PRECIOUS",     dec: 2 },
  copper:   { symbol: "HG=F",     name: "Copper High Grade",        unit: "$/lb",             cat: "BASE_METALS",  dec: 4 },
  alum:     { symbol: "ALI=F",    name: "LME Aluminium",            unit: "$/MT",             cat: "BASE_METALS",  dec: 2 },
  platinum: { symbol: "PL=F",     name: "Platinum Futures",         unit: "$/oz",             cat: "PRECIOUS",     dec: 2 },
  cotton:   { symbol: "CT=F",     name: "Cotton #2 Futures",        unit: "USc/lb",           cat: "AGRI_CHEM",    dec: 2 },
  usdinr:   { symbol: "INR=X",    name: "USD / INR Spot",           unit: "₹/$",              cat: "FX_RATES",     dec: 4 },
  eurinr:   { symbol: "EURINR=X", name: "EUR / INR Spot",           unit: "₹/€",              cat: "FX_RATES",     dec: 4 },
  gbpinr:   { symbol: "GBPINR=X", name: "GBP / INR Spot",          unit: "₹/£",              cat: "FX_RATES",     dec: 4 },
  gsec:     { symbol: "^TNX",     name: "Benchmark 10Y Yield",      unit: "%",                cat: "RATES",        dec: 3 },
};

/**
 * Returns offline stubs for all commodity keys.
 * Replace stub generation with a real feed call when available.
 */
export async function fetchLiveCommodities() {
  const map = {};
  for (const [key, meta] of Object.entries(COMMODITY_META)) {
    map[key] = {
      key,
      symbol: meta.symbol,
      name: meta.name,
      cat: meta.cat,
      unit: meta.unit,
      domesticPrice: null,
      domesticUnit: meta.unit,
      last: null,
      prevClose: null,
      high24h: null,
      low24h: null,
      chg: null,
      pct: null,
      isLive: false,
      source: "Commodity Feed Offline — wire MCX / Bloomberg feed",
      timestamp: new Date().toISOString(),
    };
  }
  return map;
}

export function getCommodityStream(req, res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const sendTick = async () => {
    try {
      const data = await fetchLiveCommodities();
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch (_e) {}
  };

  sendTick();
  const intervalId = setInterval(sendTick, 5000);

  req.on("close", () => {
    clearInterval(intervalId);
  });
}
