import { getMarketSessionStatus, getMarketIndices } from "../services/marketService.js";
import { fetchLiveCommodities, getCommodityStream } from "../services/commodityService.js";

export function handleGetMarketSession(req, res) {
  const session = getMarketSessionStatus();
  res.json({ success: true, data: session });
}

export async function handleGetMarketPulse(req, res, next) {
  try {
    const pulse = await getMarketIndices();
    res.json({ success: true, data: pulse });
  } catch (err) {
    next(err);
  }
}

export async function handleGetCommodities(req, res, next) {
  try {
    const commodities = await fetchLiveCommodities();
    res.json({ success: true, timestamp: new Date().toISOString(), data: commodities });
  } catch (err) {
    next(err);
  }
}

export function handleStreamCommodities(req, res) {
  getCommodityStream(req, res);
}
