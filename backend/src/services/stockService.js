/**
 * Stock Service - Equities Database, Quotes & Financials
 */

// Core anchor companies with comprehensive institutional data
const CORE_EQUITY_REGISTRY = [
  {
    symbol: "RELIANCE",
    name: "Reliance Industries Limited",
    isin: "INE002A01018",
    sector: "Oil, Gas & Consumable Fuels",
    series: "EQ",
    price: 2745.50,
    change: +18.20,
    pctChange: +0.67,
    mcapCr: 1857400,
    salesCr: 898000,
    ebitdaCr: 178000,
    patCr: 79000,
    pe: 23.5,
    pb: 2.1,
    roe: 9.8,
    roce: 10.4,
    de: 0.42,
    orderBookCr: 45000,
    high52: 3217.90,
    low52: 2220.30,
    volume: 5420100,
  },
  {
    symbol: "TCS",
    name: "Tata Consultancy Services Limited",
    isin: "INE467B01029",
    sector: "Information Technology",
    series: "EQ",
    price: 4120.00,
    change: +35.40,
    pctChange: +0.87,
    mcapCr: 1490500,
    salesCr: 240890,
    ebitdaCr: 65200,
    patCr: 46100,
    pe: 32.3,
    pb: 14.8,
    roe: 48.5,
    roce: 59.2,
    de: 0.0,
    orderBookCr: 382000,
    high52: 4585.90,
    low52: 3313.00,
    volume: 1890300,
  },
  {
    symbol: "HDFCBANK",
    name: "HDFC Bank Limited",
    isin: "INE040A01034",
    sector: "Financial Services",
    series: "EQ",
    price: 1680.25,
    change: +12.80,
    pctChange: +0.77,
    mcapCr: 1280000,
    salesCr: 315000,
    ebitdaCr: 95000,
    patCr: 64000,
    pe: 19.8,
    pb: 2.8,
    roe: 16.5,
    roce: 15.2,
    de: 6.8,
    orderBookCr: 2500000,
    high52: 1794.00,
    low52: 1363.55,
    volume: 14205000,
  },
  {
    symbol: "INFY",
    name: "Infosys Limited",
    isin: "INE009A01021",
    sector: "Information Technology",
    series: "EQ",
    price: 1890.10,
    change: -8.40,
    pctChange: -0.44,
    mcapCr: 785000,
    salesCr: 153670,
    ebitdaCr: 38900,
    patCr: 26240,
    pe: 29.9,
    pb: 8.6,
    roe: 31.8,
    roce: 40.5,
    de: 0.05,
    orderBookCr: 125000,
    high52: 1991.45,
    low52: 1358.35,
    volume: 4520000,
  },
  {
    symbol: "ICICIBANK",
    name: "ICICI Bank Limited",
    isin: "INE090A01021",
    sector: "Financial Services",
    series: "EQ",
    price: 1245.80,
    change: +14.60,
    pctChange: +1.19,
    mcapCr: 875000,
    salesCr: 210000,
    ebitdaCr: 72000,
    patCr: 44500,
    pe: 18.2,
    pb: 3.1,
    roe: 18.2,
    roce: 16.8,
    de: 5.9,
    orderBookCr: 1800000,
    high52: 1300.90,
    low52: 915.00,
    volume: 9850000,
  },
  {
    symbol: "LT",
    name: "Larsen & Toubro Limited",
    isin: "INE018A01030",
    sector: "Construction & Engineering",
    series: "EQ",
    price: 3560.40,
    change: +42.10,
    pctChange: +1.20,
    mcapCr: 489000,
    salesCr: 221000,
    ebitdaCr: 25400,
    patCr: 13100,
    pe: 37.3,
    pb: 5.2,
    roe: 15.6,
    roce: 14.8,
    de: 1.1,
    orderBookCr: 490000,
    high52: 3948.60,
    low52: 2872.00,
    volume: 1620000,
  },
  {
    symbol: "ITC",
    name: "ITC Limited",
    isin: "INE154A01025",
    sector: "Fast Moving Consumer Goods",
    series: "EQ",
    price: 495.20,
    change: -1.80,
    pctChange: -0.36,
    mcapCr: 618000,
    salesCr: 76500,
    ebitdaCr: 26800,
    patCr: 20400,
    pe: 28.5,
    pb: 8.4,
    roe: 28.6,
    roce: 37.5,
    de: 0.0,
    orderBookCr: 0,
    high52: 528.50,
    low52: 399.30,
    volume: 8120000,
  },
  {
    symbol: "TATAMOTORS",
    name: "Tata Motors Limited",
    isin: "INE155A01022",
    sector: "Automobile and Auto Components",
    series: "EQ",
    price: 920.50,
    change: +16.30,
    pctChange: +1.80,
    mcapCr: 338000,
    salesCr: 437000,
    ebitdaCr: 62000,
    patCr: 31800,
    pe: 10.6,
    pb: 3.8,
    roe: 42.1,
    roce: 24.3,
    de: 1.2,
    orderBookCr: 120000,
    high52: 1179.00,
    low52: 635.00,
    volume: 11400000,
  },
];

export function searchStocks({ query = "", sector = "", page = 1, limit = 20 }) {
  const q = query.trim().toUpperCase();
  let results = CORE_EQUITY_REGISTRY;

  if (q) {
    results = results.filter(
      (s) => s.symbol.includes(q) || s.name.toUpperCase().includes(q) || s.isin.includes(q)
    );
  }

  if (sector && sector !== "ALL") {
    results = results.filter((s) => s.sector.toLowerCase() === sector.toLowerCase());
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

export function getStockBySymbol(symbol) {
  if (!symbol) return null;
  const sym = symbol.trim().toUpperCase();
  const stock = CORE_EQUITY_REGISTRY.find((s) => s.symbol === sym);
  if (stock) return stock;

  // Generate deterministic synthetic profile for unseeded NSE ticker
  return {
    symbol: sym,
    name: `${sym} Limited (NSE Listing)`,
    isin: `INE${sym.padEnd(6, "0")}0101`,
    sector: "Diversified / General Equity",
    series: "EQ",
    price: 1000.0,
    change: +5.0,
    pctChange: +0.5,
    mcapCr: 25000,
    salesCr: 8000,
    ebitdaCr: 1500,
    patCr: 750,
    pe: 22.0,
    pb: 3.0,
    roe: 14.5,
    roce: 15.0,
    de: 0.5,
    orderBookCr: 5000,
    high52: 1250.0,
    low52: 780.0,
    volume: 500000,
  };
}

export function getOrderBookDepth(symbol) {
  const stock = getStockBySymbol(symbol);
  const p = stock ? stock.price : 1000.0;
  return {
    symbol: stock.symbol,
    cmp: p,
    bids: [
      { price: Number((p - 0.05).toFixed(2)), qty: 15000, orders: 42 },
      { price: Number((p - 0.10).toFixed(2)), qty: 28500, orders: 85 },
      { price: Number((p - 0.15).toFixed(2)), qty: 45000, orders: 120 },
      { price: Number((p - 0.20).toFixed(2)), qty: 72000, orders: 180 },
      { price: Number((p - 0.25).toFixed(2)), qty: 110000, orders: 250 },
    ],
    asks: [
      { price: Number((p + 0.05).toFixed(2)), qty: 12000, orders: 38 },
      { price: Number((p + 0.10).toFixed(2)), qty: 31000, orders: 92 },
      { price: Number((p + 0.15).toFixed(2)), qty: 49000, orders: 135 },
      { price: Number((p + 0.20).toFixed(2)), qty: 68000, orders: 175 },
      { price: Number((p + 0.25).toFixed(2)), qty: 105000, orders: 240 },
    ],
    totalBidQty: 270500,
    totalAskQty: 265000,
  };
}
