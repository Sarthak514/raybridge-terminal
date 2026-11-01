/**
 * Market Service - Live Indian Market Sessions, Indices & Macro Indicators
 */
import { getUnifiedIndices } from "./marketDataGateway.js";

export function getMarketSessionStatus() {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const istTime = new Date(utc + 3600000 * 5.5);
  const day = istTime.getDay();
  const hours = istTime.getHours();
  const minutes = istTime.getMinutes();
  const timeInMinutes = hours * 60 + minutes;

  const isWeekday = day >= 1 && day <= 5;
  const isMarketHours = timeInMinutes >= 555 && timeInMinutes <= 930;
  const isPreOpen = timeInMinutes >= 540 && timeInMinutes < 555;

  let sessionStatus = "NSE/BSE SESSION: MARKET CLOSED";
  if (isWeekday) {
    if (isMarketHours) sessionStatus = "NSE/BSE SESSION: LIVE (09:15 - 15:30 IST)";
    else if (isPreOpen) sessionStatus = "NSE/BSE SESSION: PRE-OPEN (09:00 - 09:15 IST)";
    else if (timeInMinutes > 930 && timeInMinutes <= 960) sessionStatus = "NSE/BSE SESSION: POST-CLOSING (15:30 - 16:00 IST)";
  }

  return {
    isOpen: isWeekday && isMarketHours,
    sessionStatus,
    istTime: istTime.toLocaleTimeString("en-GB", { hour12: false }) + " IST",
    istDate: istTime.toISOString().split("T")[0],
    exchange: "National Stock Exchange of India (NSE) / BSE Limited",
  };
}

export async function getMarketIndices() {
  const session = getMarketSessionStatus();
  const liveIndices = await getUnifiedIndices();

  // Separate indices and commodities cleanly
  const indices = liveIndices.filter((item) => ["NIFTY", "SENSEX", "BANKNIFTY", "INDIAVIX"].includes(item.key));
  const macroCommodities = liveIndices.filter((item) => ["BRENT", "GOLD", "USDINR"].includes(item.key));

  return {
    timestamp: new Date().toISOString(),
    session,
    source: "Live Exchange Feed (Upstox / NSE / BSE)",
    isRealtime: indices.some((i) => i.isLive),
    indices,
    macroCommodities,
  };
}
