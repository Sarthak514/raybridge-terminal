import { Router } from 'express';
import { getStockTerminalData } from '../services/cacheAsideService.js';
import { transientCache } from '../cache/transientCache.js';
import { checkTimescaleStatus } from '../db/timescalePool.js';

const router = Router();

/**
 * GET /api/terminal/stock?ticker=SYMBOL
 * Core Cache-Aside Institutional Terminal Endpoint
 */
router.get('/stock', async (req, res, next) => {
  try {
    const ticker = req.query.ticker || req.query.symbol || 'RELIANCE';
    const data = await getStockTerminalData(ticker);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/terminal/stock/:ticker
 * Parameterized route alias for flexibility
 */
router.get('/stock/:ticker', async (req, res, next) => {
  try {
    const { ticker } = req.params;
    const data = await getStockTerminalData(ticker);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/terminal/cache/stats
 * Status inspection for transient 60-second in-memory cache
 */
router.get('/cache/stats', (req, res) => {
  res.json({
    success: true,
    transientCache: transientCache.getStats(),
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/terminal/db/health
 * Direct TimescaleDB connectivity check via 'pg'
 */
router.get('/db/health', async (req, res) => {
  const status = await checkTimescaleStatus();
  res.json({
    success: true,
    database: status,
    timestamp: new Date().toISOString(),
  });
});

export default router;
