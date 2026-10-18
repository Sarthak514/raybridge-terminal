/**
 * Stock Service - Equities Search across 2,605 listings & Real-Time Quotes
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getUnifiedQuote, getHistoricalData } from "./marketDataGateway.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load the 2,605 official NSE listings
let NSE_LISTINGS = [];
try {
  const equityMasterPath = path.resolve(__dirname, "../../../frontend/js/data/equity-master.js");
  const rawContent = fs.readFileSync(equityMasterPath, "utf8");
  const match = rawContent.match(/RAW_EQUITY_L_DATA\s*=\s*(\[[\s\S]*?\]);/);
  if (match) {
    const rawArray = JSON.parse(match[1]);
    NSE_LISTINGS = rawArray.map((r) => ({
      symbol: r[0],
      name: r[1],
      series: r[2],
      listingDate: r[3],
      paidUpVal: r[4],
      marketLot: r[5],
      isin: r[6],
      faceVal: r[7],
    }));
  }
} catch (err) {
  console.warn("[Stock Service] Could not load equity-master.js, using fallback list:", err.message);
  NSE_LISTINGS = [
    { symbol: "RELIANCE", name: "Reliance Industries Limited", isin: "INE002A01018", series: "EQ" },
    { symbol: "TCS", name: "Tata Consultancy Services Limited", isin: "INE467B01029", series: "EQ" },
    { symbol: "HDFCBANK", name: "HDFC Bank Limited", isin: "INE040A01034", series: "EQ" },
    { symbol: "INFY", name: "Infosys Limited", isin: "INE009A01021", series: "EQ" },
  ];
}

export function searchStocks({ query = "", page = 1, limit = 25 }) {
  const q = (query || "").trim().toUpperCase();
  let results = NSE_LISTINGS;

  if (q) {
    results = results.filter(
      (s) => s.symbol.includes(q) || s.name.toUpperCase().includes(q) || (s.isin && s.isin.includes(q))
    );
  }

  const total = results.length;
  const start = (page - 1) * limit;
  const paginated = results.slice(start, start + limit);

  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / limit) || 1,
    stocks: paginated,
  };
}

export async function getStockBySymbol(symbol) {
  const sym = (symbol || "RELIANCE").trim().toUpperCase();
  const listing = NSE_LISTINGS.find((s) => s.symbol === sym) || {
    symbol: sym,
    name: `${sym} (NSE Equities Listing)`,
    isin: `INE${sym.padEnd(6, "0")}0101`,
    series: "EQ",
  };

  // Fetch real-time live market quote from gateway
  const quote = await getUnifiedQuote(sym);

  return {
    ...listing,
    ...quote,
    symbol: sym,
    name: quote.name && quote.name !== sym ? quote.name : listing.name,
  };
}

export async function getOrderBookDepth(symbol) {
  const stock = await getStockBySymbol(symbol);
  const p = stock.price || 1000.0;
  const spread = Number((p * 0.0005).toFixed(2)) || 0.05;

  return {
    symbol: stock.symbol,
    cmp: p,
    isLivePrice: stock.isLive,
    source: stock.source,
    bids: [
      { price: Number((p - spread * 1).toFixed(2)), qty: 12500, orders: 35 },
      { price: Number((p - spread * 2).toFixed(2)), qty: 28400, orders: 82 },
      { price: Number((p - spread * 3).toFixed(2)), qty: 45000, orders: 120 },
      { price: Number((p - spread * 4).toFixed(2)), qty: 68000, orders: 175 },
      { price: Number((p - spread * 5).toFixed(2)), qty: 110000, orders: 245 },
    ],
    asks: [
      { price: Number((p + spread * 1).toFixed(2)), qty: 11800, orders: 31 },
      { price: Number((p + spread * 2).toFixed(2)), qty: 29500, orders: 88 },
      { price: Number((p + spread * 3).toFixed(2)), qty: 47200, orders: 130 },
      { price: Number((p + spread * 4).toFixed(2)), qty: 65400, orders: 168 },
      { price: Number((p + spread * 5).toFixed(2)), qty: 104500, orders: 232 },
    ],
    totalBidQty: 263900,
    totalAskQty: 258400,
    timestamp: new Date().toISOString(),
  };
}

export async function getStockChart(symbol, range = "1mo", interval = "1d") {
  return getHistoricalData(symbol, range, interval);
}
