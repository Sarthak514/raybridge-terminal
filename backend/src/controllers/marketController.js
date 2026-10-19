import { getMarketSessionStatus, getMarketIndices } from "../services/marketService.js";
import { fetchLiveCommodities, getCommodityStream } from "../services/commodityService.js";
import { getMarketSnapshot, setMarketSnapshot } from "../db/redis.js";

export function handleGetMarketSession(req, res) {
  const session = getMarketSessionStatus();
  res.json({ success: true, data: session });
}

export async function handleGetMarketPulse(req, res, next) {
  try {
    // Check speed layer
    const cached = await getMarketSnapshot("indices");
    if (cached) {
      return res.json({ success: true, source: "Redis Cache Hit", data: cached.data || cached });
    }

    const pulse = await getMarketIndices();
    if (pulse) {
      await setMarketSnapshot("indices", pulse, 15);
    }
    res.json({ success: true, source: "Live Stream", data: pulse });
  } catch (err) {
    next(err);
  }
}

export async function handleGetCommodities(req, res, next) {
  try {
    // Check speed layer
    const cached = await getMarketSnapshot("commodities");
    if (cached) {
      return res.json({ 
        success: true, 
        source: "Redis Speed Layer (Cache Hit)",
        timestamp: new Date().toISOString(), 
        data: cached.data || cached 
      });
    }

    const commodities = await fetchLiveCommodities();
    if (commodities) {
      await setMarketSnapshot("commodities", commodities, 30);
    }
    res.json({ 
      success: true, 
      source: "Upstream Exchange Feed",
      timestamp: new Date().toISOString(), 
      data: commodities 
    });
  } catch (err) {
    next(err);
  }
}

export function handleStreamCommodities(req, res) {
  getCommodityStream(req, res);
}
