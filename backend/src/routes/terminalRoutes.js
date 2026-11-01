import { computeInstitutionalValuation, evaluateUniversalRegistryBatch } from '../services/institutionalValuationService.js';
import { getCorporateLinksFromDb } from '../services/splcService.js';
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


/**
 * GET /api/terminal/corporate-links?ticker=SYMBOL
 * High-Precision Audited SPLC & Raw Material Networks Endpoint
 * Strictly adheres to Company-Specific Verification Rule:
 * - Real-world entities only (e.g. ZF Passive Safety US Inc for INDO-MIM)
 * - Undisclosed revenue percentages preserved as NULL with 'Undisclosed in Statutory Filings'
 */
router.get('/corporate-links', async (req, res, next) => {
  try {
    const ticker = req.query.ticker || req.query.symbol || 'RELIANCE';
    const data = await getCorporateLinksFromDb(ticker);
    res.json({
      success: true,
      ...data,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});


/**
 * GET /api/terminal/institutional-valuation?ticker=SYMBOL
 * Deterministic 3-Layer Institutional Valuation Engine:
 * - Layer 1: Anti-GIGO Accounting Identity & Extraction Firewall
 * - Layer 2: Financial Computation DAG (Strictly Typed FinancialUnit, WACC, DCF)
 * - Layer 3: Institutional Edge-Case & Financial Reality Handler (Negative FCF, Multi-Currency, BFSI, Distressed Leverage)
 * - Persists normalized output & lineage metadata to Neon Postgres (financial_dag_evaluations)
 */

/**
 * ALL /api/terminal/institutional-valuation/batch
 * Batch evaluate stocks across the universal 2,605 registry
 */
router.all('/institutional-valuation/batch', async (req, res, next) => {
  try {
    const rawSyms = req.body?.symbols || req.query?.symbols;
    const symbols = Array.isArray(rawSyms) ? rawSyms : (typeof rawSyms === 'string' ? rawSyms.split(',').map(s => s.trim().toUpperCase()) : null);
    const result = await evaluateUniversalRegistryBatch({ symbols });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.get('/institutional-valuation', async (req, res, next) => {
  try {
    const ticker = req.query.ticker || req.query.symbol || 'RELIANCE';
    const sector = req.query.sector;
    const result = await computeInstitutionalValuation(ticker, { sector });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
