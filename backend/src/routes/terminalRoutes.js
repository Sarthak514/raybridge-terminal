import { Router } from 'express';
import { getStockTerminalData } from '../services/cacheAsideService.js';
import { transientCache } from '../cache/transientCache.js';
import { checkTimescaleStatus } from '../db/timescalePool.js';

const router = Router();

/**
 * GET /api/terminal/stock?ticker=SYMBOL&period=annual|quarterly
 * Core Cache-Aside Institutional Terminal Endpoint
 * Returns:
 * - Ordered financial_statements array (FY16 -> FY25 or Q1FY24 -> Q4FY25)
 * - Trailing quarterly_statements and annual_statements pre-loaded
 * - Transient real-time price & NLP text sentiment (TTL: 60s)
 */
router.get('/stock', async (req, res, next) => {
  try {
    const ticker = req.query.ticker || req.query.symbol || 'RELIANCE';
    const period = req.query.period || req.query.view || 'annual';
    const data = await getStockTerminalData(ticker, { period });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/terminal/stock/:ticker?period=annual|quarterly
 * Parameterized route alias for flexibility
 */
router.get('/stock/:ticker', async (req, res, next) => {
  try {
    const { ticker } = req.params;
    const period = req.query.period || req.query.view || 'annual';
    const data = await getStockTerminalData(ticker, { period });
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
