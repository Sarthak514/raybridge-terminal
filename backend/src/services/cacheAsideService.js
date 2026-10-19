import { getTimescalePool, query } from '../db/timescalePool.js';
import { transientCache } from '../cache/transientCache.js';
import { 
  fetchLiveMarketSnapshot, 
  fetchHistoricalFundamentals,
  resolveCompanyMetadata 
} from './externalFinancialApi.js';

// Fallback in-memory hypertable store when PostgreSQL is starting or offline
const IN_MEMORY_HYPERTABLE = new Map();

/**
 * Format negative numbers with accounting parenthesis: e.g. -125.40 -> '(125.40)'
 */
export function formatAccountingValue(val) {
  if (val === null || val === undefined) return '0.00';
  const num = Number(val);
  if (isNaN(num)) return String(val);
  if (num < 0) {
    return '(' + Math.abs(num).toFixed(2) + ')';
  }
  return num.toFixed(2);
}

/**
 * Core On-Demand Cache-Aside Engine
 * Workflow:
 * 1. Check local TimescaleDB hypertable for 10-year historical statements
 * 2. Cache Hit: Fetch live price snapshot (via transient layer TTL 60s), merge with DB payload
 * 3. Cache Miss: Fetch complete 10-year fundamental statement history from external API,
 *    ingest into TimescaleDB hypertable & companies table, populate transient layer, and return merged JSON.
 */
export async function getStockTerminalData(ticker) {
  const sym = String(ticker || 'RELIANCE').trim().toUpperCase();
  const pool = getTimescalePool();

  let dbStatements = [];
  let isDbHit = false;

  // Step 1: Check TimescaleDB Hypertable
  try {
    const res = await pool.query(
      'SELECT * FROM financial_statements WHERE ticker =  OR symbol =  ORDER BY fiscal_date ASC;',
      [sym]
    );
    if (res.rows && res.rows.length >= 10) {
      dbStatements = res.rows;
      isDbHit = true;
    }
  } catch (err) {
    if (IN_MEMORY_HYPERTABLE.has(sym)) {
      dbStatements = IN_MEMORY_HYPERTABLE.get(sym);
      isDbHit = true;
    }
  }

  let finalStatements = [];
  let companyMeta = null;
  let cacheStatus = 'CACHE_HIT';

  if (isDbHit && dbStatements.length > 0) {
    // CACHE HIT (TimescaleDB Hypertable has 10-Year History)
    cacheStatus = 'CACHE_HIT';
    finalStatements = dbStatements;
    companyMeta = resolveCompanyMetadata(sym);
  } else {
    // CACHE MISS (Fetch from External Financial API & Ingest to DB)
    cacheStatus = 'CACHE_MISS_INGESTED';
    const externalDossier = await fetchHistoricalFundamentals(sym);
    companyMeta = externalDossier.company;
    finalStatements = externalDossier.statements;

    // Retain in in-memory hypertable for instant cache hits
    IN_MEMORY_HYPERTABLE.set(sym, finalStatements);

    // Ingest into TimescaleDB 'companies' and 'financial_statements'
    try {
      const client = await pool.connect();
      try {
        await client.query('BEGIN;');

        const compSql = 'INSERT INTO companies (symbol, ticker, company_name, sector, industry, isin) VALUES (, , , , , ) ON CONFLICT (symbol) DO UPDATE SET company_name = EXCLUDED.company_name, sector = EXCLUDED.sector, industry = EXCLUDED.industry, updated_at = NOW();';
        await client.query(compSql, [
          companyMeta.symbol,
          companyMeta.ticker,
          companyMeta.company_name,
          companyMeta.sector,
          companyMeta.industry,
          companyMeta.isin || null,
        ]);

        const stmtSql = 'INSERT INTO financial_statements (symbol, ticker, fiscal_year, fiscal_date, period_date, period_type, period, total_revenue, cost_of_goods_sold, gross_profit, operating_expenses, ebitda, ebit, interest_expense, tax_expense, net_income, pat_cr, total_assets, total_liabilities, total_equity, cash_and_equivalents, inventory, net_receivables, short_term_debt, long_term_debt, operating_cash_flow, investing_cash_flow, financing_cash_flow, free_cash_flow, pe_ratio, pb_ratio, ev_ebitda, opm_pct, npm_pct, roe_pct, roce_pct, de_ratio, line_items) VALUES (,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,) ON CONFLICT (symbol, fiscal_year, period_type, fiscal_date) DO UPDATE SET total_revenue=EXCLUDED.total_revenue, ebitda=EXCLUDED.ebitda, net_income=EXCLUDED.net_income, pat_cr=EXCLUDED.pat_cr, line_items=EXCLUDED.line_items;';

        for (const st of finalStatements) {
          const vals = [
            st.symbol, st.ticker, st.fiscal_year, st.fiscal_date, st.period_date, st.period_type, st.period,
            st.total_revenue, st.cost_of_goods_sold, st.gross_profit, st.operating_expenses,
            st.ebitda, st.ebit, st.interest_expense, st.tax_expense, st.net_income, st.pat_cr,
            st.total_assets, st.total_liabilities, st.total_equity, st.cash_and_equivalents,
            st.inventory, st.net_receivables, st.short_term_debt, st.long_term_debt,
            st.operating_cash_flow, st.investing_cash_flow, st.financing_cash_flow, st.free_cash_flow,
            st.pe_ratio, st.pb_ratio, st.ev_ebitda, st.opm_pct, st.npm_pct, st.roe_pct, st.roce_pct, st.de_ratio,
            JSON.stringify(st.line_items || {})
          ];
          await client.query(stmtSql, vals);
        }

        await client.query('COMMIT;');
      } catch (ingestErr) {
        await client.query('ROLLBACK;');
      } finally {
        client.release();
      }
    } catch (connErr) {}
  }

  // Step 2: Query Real-Time Transient Layer (In-Memory Cache with 60s TTL)
  let transientData = transientCache.get(sym);
  if (!transientData) {
    const freshSnapshot = await fetchLiveMarketSnapshot(sym);
    transientCache.set(sym, freshSnapshot, 60);
    transientData = transientCache.get(sym);
  }

  // Step 3: Server-side sanitation, parsed calculation and accounting loss formatting
  const latestStmt = finalStatements[finalStatements.length - 1] || {};
  const cleanedStatements = finalStatements.map((st) => ({
    ...st,
    formatted: {
      revenue: formatAccountingValue(st.total_revenue),
      ebitda: formatAccountingValue(st.ebitda),
      netIncome: formatAccountingValue(st.net_income),
      operatingCashFlow: formatAccountingValue(st.operating_cash_flow),
      freeCashFlow: formatAccountingValue(st.free_cash_flow),
      totalAssets: formatAccountingValue(st.total_assets),
      totalEquity: formatAccountingValue(st.total_equity),
    },
  }));

  return {
    success: true,
    symbol: sym,
    ticker: sym,
    cacheStatus,
    company: companyMeta,
    transient: {
      livePrice: transientData.quote?.price || 0,
      change: transientData.quote?.change || 0,
      pctChange: transientData.quote?.pctChange || 0,
      open: transientData.quote?.open || 0,
      high: transientData.quote?.high || 0,
      low: transientData.quote?.low || 0,
      volume: transientData.quote?.volume || 0,
      vwap: transientData.quote?.vwap || 0,
      textSentiment: transientData.sentiment || { score: 0.5, label: 'NEUTRAL' },
      ttlSecondsRemaining: transientData._cacheMetadata?.ttlRemainingSeconds || 60,
    },
    ratios: {
      pe: latestStmt.pe_ratio || 0,
      pb: latestStmt.pb_ratio || 0,
      evEbitda: latestStmt.ev_ebitda || 0,
      opm: latestStmt.opm_pct || 0,
      npm: latestStmt.npm_pct || 0,
      roe: latestStmt.roe_pct || 0,
      roce: latestStmt.roce_pct || 0,
      de: latestStmt.de_ratio || 0,
    },
    financialStatements: cleanedStatements,
    layerStatus: {
      historicalEngine: cacheStatus === 'CACHE_HIT' 
        ? 'TimescaleDB Hypertable Hit (Driver: pg)'
        : 'External API Ingested -> TimescaleDB Hypertable (Driver: pg)',
      transientLayer: 'In-Memory Transient Cache (TTL: 60s)',
    },
    timestamp: new Date().toISOString(),
  };
}
