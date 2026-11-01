import { Router } from "express";
import {
  triggerXBRLIngestion,
  triggerBatchIngestion,
  getSymbolFilingsStatus,
} from "../services/xbrlBridgeService.js";

const router = Router();

/**
 * POST /api/xbrl/ingest
 * Body: { symbol: string, validateArchetypes?: boolean }
 */
router.post("/ingest", async (req, res) => {
  const { symbol, validateArchetypes } = req.body;
  if (!symbol) {
    return res.status(400).json({ error: "Missing required 'symbol' field" });
  }

  try {
    const result = await triggerXBRLIngestion(symbol, { validateArchetypes });
    res.json(result);
  } catch (err) {
    console.error(`[XBRL Route] Ingestion error for ${symbol}:`, err.message);
    res.status(500).json({
      error: "XBRL Ingestion Pipeline failed",
      symbol,
      message: err.message,
    });
  }
});

/**
 * GET /api/xbrl/status/:symbol
 * Checks filings present in Neon DB
 */
router.get("/status/:symbol", async (req, res) => {
  const { symbol } = req.params;
  try {
    const status = await getSymbolFilingsStatus(symbol);
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/xbrl/batch
 * Sweeps raw_data_warehouse and ingests pending XBRL and concall files
 */
router.post("/batch", async (req, res) => {
  try {
    const result = await triggerBatchIngestion();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
