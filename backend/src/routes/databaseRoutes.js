import { Router } from "express";
import { checkTimescaleHealth, initTimescaleSchema, getTimeBucketRollups } from "../db/timescale.js";
import { seedAllData } from "../db/seeder.js";
import { checkRedisHealth, getLivePrice, setLivePrice } from "../db/redis.js";
import { 
  ingestLiveTick, 
  getUnifiedStockTerminalData,
  ingestCompanyHistoricalDossier 
} from "../services/inboundWorkerService.js";
import { getStockBySymbol } from "../services/stockService.js";

const router = Router();

/**
 * GET /api/db/status
 * Comprehensive health & diagnostic status for TimescaleDB & Upstash Redis
 */
router.get("/status", async (req, res) => {
  const timescaleHealth = await checkTimescaleHealth();
  const redisHealth = await checkRedisHealth();

  res.json({
    success: true,
    service: "RayBridge Institutional Dual-Tier Data Engine",
    architecture: {
      historicalEngine: "TimescaleDB (Hypertables, Relational SQL, time_bucket())",
      speedLayer: "Upstash Redis (In-Memory Transient Live Cache)",
      pipeline: "[Financial Filings / APIs] -> [Inbound Workers] -> [Upstash Redis & TimescaleDB] -> [Unified API]"
    },
    timescaleDb: timescaleHealth,
    redisCache: redisHealth,
    timestamp: new Date().toISOString(),
  });
});

/**
 * POST /api/db/init
 * Initialize TimescaleDB schema, indexes, hypertables, and compression policies
 */
router.post("/init", async (req, res, next) => {
  try {
    const result = await initTimescaleSchema();
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/db/stocks/:symbol/snapshot
 * Unified Terminal Data Endpoint:
 * Pulls 10-year background history from TimescaleDB and layers live tick from Redis on top
 */
router.get("/stocks/:symbol/snapshot", async (req, res, next) => {
  try {
    const { symbol } = req.params;
    const data = await getUnifiedStockTerminalData(symbol);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/db/stocks/:symbol/live
 * Pulls ultra-low-latency real-time tick directly from Upstash Redis cache
 */
router.get("/stocks/:symbol/live", async (req, res, next) => {
  try {
    const { symbol } = req.params;
    let liveTick = await getLivePrice(symbol);
    if (!liveTick) {
      const stock = await getStockBySymbol(symbol);
      if (stock) {
        liveTick = stock;
        await setLivePrice(symbol, stock);
      }
    }
    res.json({ success: true, symbol: symbol.toUpperCase(), source: "Upstash Redis Speed Layer", data: liveTick });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/db/stocks/:symbol/rollups
 * Native TimescaleDB time_bucket() grouping demonstration
 */
router.get("/stocks/:symbol/rollups", async (req, res, next) => {
  try {
    const { symbol } = req.params;
    const interval = req.query.interval || "1 month";
    const rollups = await getTimeBucketRollups(symbol, interval);
    res.json({
      success: true,
      symbol: symbol.toUpperCase(),
      interval,
      feature: "TimescaleDB time_bucket() native aggregation",
      data: rollups || []
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/db/ingest/live
 * Inbound worker endpoint to push tick into Redis & TimescaleDB
 */
router.post("/ingest/live", async (req, res, next) => {
  try {
    const { symbol, price, change, pctChange, volume, high, low, open } = req.body;
    if (!symbol || price === undefined) {
      return res.status(400).json({ success: false, error: "symbol and price required" });
    }
    const result = await ingestLiveTick(symbol, { price, change, pctChange, volume, high, low, open });
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
});

export default router;
