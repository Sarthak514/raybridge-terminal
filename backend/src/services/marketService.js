/**
 * Market Service - Indian Market Sessions, Indices & Macro Commodities
 */

export function getMarketSessionStatus() {
  const now = new Date();
  // IST is UTC + 5:30
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const istTime = new Date(utc + 3600000 * 5.5);
  const day = istTime.getDay(); // 0 is Sunday, 6 is Saturday
  const hours = istTime.getHours();
  const minutes = istTime.getMinutes();
  const timeInMinutes = hours * 60 + minutes;

  // Trading hours: Mon-Fri 09:15 to 15:30 IST (555 to 930 mins)
  const isWeekday = day >= 1 && day <= 5;
  const isMarketHours = timeInMinutes >= 555 && timeInMinutes <= 930;
  const isPreOpen = timeInMinutes >= 540 && timeInMinutes < 555;

  let sessionStatus = "MARKET CLOSED";
  if (isWeekday) {
    if (isMarketHours) sessionStatus = "LIVE (NORMAL TRADING)";
    else if (isPreOpen) sessionStatus = "PRE-OPEN SESSION";
    else if (timeInMinutes > 930 && timeInMinutes <= 960) sessionStatus = "POST-CLOSING SESSION";
  }

  return {
    isOpen: isWeekday && isMarketHours,
    sessionStatus,
    istTime: istTime.toLocaleTimeString("en-GB", { hour12: false }) + " IST",
    istDate: istTime.toISOString().split("T")[0],
    exchange: "NSE / BSE Official Session",
  };
}

export function getMarketIndices() {
  const session = getMarketSessionStatus();
  return {
    timestamp: new Date().toISOString(),
    session,
    indices: [
      {
        symbol: "NIFTY 50",
        name: "Nifty 50 Index",
        last: 24850.30,
        change: +145.20,
        pctChange: +0.59,
        open: 24720.10,
        high: 24890.45,
        low: 24690.80,
        pe: 22.45,
        pb: 4.12,
        divYield: 1.28,
        advances: 34,
        declines: 16,
      },
      {
        symbol: "SENSEX",
        name: "BSE Sensex 30",
        last: 81380.50,
        change: +460.10,
        pctChange: +0.57,
        open: 80950.00,
        high: 81520.30,
        low: 80890.15,
        pe: 23.80,
        pb: 3.95,
        divYield: 1.15,
        advances: 21,
        declines: 9,
      },
      {
        symbol: "BANKNIFTY",
        name: "Nifty Bank Index",
        last: 51240.80,
        change: +380.40,
        pctChange: +0.75,
        open: 50920.00,
        high: 24890.45,
        low: 50810.20,
        pe: 15.60,
        pb: 2.10,
        divYield: 1.05,
        advances: 9,
        declines: 3,
      },
      {
        symbol: "INDIAVIX",
        name: "India Volatility Index",
        last: 13.45,
        change: -0.62,
        pctChange: -4.41,
        open: 14.10,
        high: 14.30,
        low: 13.20,
        sentiment: "LOW RISK / STABLE",
      },
    ],
    macroCommodities: [
      { key: "brent", name: "Brent Crude Oil", last: 74.20, unit: "$/bbl", change: +0.45 },
      { key: "gold", name: "Gold MCX (10g)", last: 77850, unit: "INR", change: +320 },
      { key: "silver", name: "Silver MCX (1kg)", last: 91400, unit: "INR", change: +580 },
      { key: "usdinr", name: "USD / INR Spot", last: 84.05, unit: "INR/$", change: +0.02 },
    ],
  };
}
