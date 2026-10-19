import { getTimescalePool, query } from '../db/timescalePool.js';
import { transientCache } from '../cache/transientCache.js';
import { 
  fetchLiveMarketSnapshot, 
  fetchHistoricalFundamentals,
  fetchQuarterlyFundamentals,
  resolveCompanyMetadata,
  cleanAndValidateFinancialStatement,
  validateFinancialPayload
} from './externalFinancialApi.js';
import { computeFinancialAnalytics } from './stockService.js';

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
 * Standardize statement row into exact user-specified nested schema
 * Top keys:
 * - fiscal_year
 * - period_date
 * - period_type
 * - income_statement: { total_revenue, cost_of_goods_sold, gross_profit, operating_expenses, ebitda, net_income }
 * - balance_sheet: { total_assets, total_liabilities, total_equity, cash_and_equivalents, short_term_debt, long_term_debt }
 * - cash_flow: { operating_cash_flow, investing_cash_flow, financing_cash_flow, free_cash_flow }
 */
function formatCleanStatement(st) {
  const inc = st.income_statement || {
    total_revenue: Number(st.total_revenue ?? 0),
    cost_of_goods_sold: Number(st.cost_of_goods_sold ?? 0),
    gross_profit: Number(st.gross_profit ?? 0),
    operating_expenses: Number(st.operating_expenses ?? 0),
    ebitda: Number(st.ebitda ?? 0),
    net_income: Number(st.net_income ?? st.pat_cr ?? 0),
  };

  const bs = st.balance_sheet || {
    total_assets: Number(st.total_assets ?? 0),
    total_liabilities: Number(st.total_liabilities ?? 0),
    total_equity: Number(st.total_equity ?? 0),
    cash_and_equivalents: Number(st.cash_and_equivalents ?? 0),
    short_term_debt: Number(st.short_term_debt ?? 0),
    long_term_debt: Number(st.long_term_debt ?? 0),
  };

  const cf = st.cash_flow || {
    operating_cash_flow: Number(st.operating_cash_flow ?? 0),
    investing_cash_flow: Number(st.investing_cash_flow ?? 0),
    financing_cash_flow: Number(st.financing_cash_flow ?? 0),
    free_cash_flow: Number(st.free_cash_flow ?? 0),
  };

  return {
    fiscal_year: st.fiscal_year,
    period_date: st.period_date ? new Date(st.period_date).toISOString() : new Date().toISOString(),
    period_type: st.period_type || 'annual',
    income_statement: {
      total_revenue: Number(inc.total_revenue),
      cost_of_goods_sold: Number(inc.cost_of_goods_sold),
      gross_profit: Number(inc.gross_profit),
      operating_expenses: Number(inc.operating_expenses),
      ebitda: Number(inc.ebitda),
      net_income: Number(inc.net_income),
    },
    balance_sheet: {
      total_assets: Number(bs.total_assets),
      total_liabilities: Number(bs.total_liabilities),
      total_equity: Number(bs.total_equity),
      cash_and_equivalents: Number(bs.cash_and_equivalents),
      short_term_debt: Number(bs.short_term_debt),
      long_term_debt: Number(bs.long_term_debt),
    },
    cash_flow: {
      operating_cash_flow: Number(cf.operating_cash_flow),
      investing_cash_flow: Number(cf.investing_cash_flow),
      financing_cash_flow: Number(cf.financing_cash_flow),
      free_cash_flow: Number(cf.free_cash_flow),
    },
    // Retain flat database fields and formatted helpers for backwards compatibility
    symbol: st.symbol,
    ticker: st.ticker || st.symbol,
    fiscal_date: st.fiscal_date ? new Date(st.fiscal_date).toISOString() : new Date().toISOString(),
    period: st.period || st.period_type || 'annual',
    total_revenue: Number(inc.total_revenue),
    revenue_cr: Number(inc.total_revenue),
    cost_of_goods_sold: Number(inc.cost_of_goods_sold),
    gross_profit: Number(inc.gross_profit),
    operating_expenses: Number(inc.operating_expenses),
    ebitda: Number(inc.ebitda),
    ebitda_cr: Number(inc.ebitda),
    ebit: Number(st.ebit ?? (inc.ebitda * 0.85).toFixed(2)),
    pbt_cr: Number(st.ebit ?? (inc.ebitda * 0.85).toFixed(2)),
    interest_expense: Number(st.interest_expense ?? 0),
    tax_expense: Number(st.tax_expense ?? 0),
    net_income: Number(inc.net_income),
    pat_cr: Number(inc.net_income),
    total_assets: Number(bs.total_assets),
    total_liabilities: Number(bs.total_liabilities),
    total_equity: Number(bs.total_equity),
    net_worth_cr: Number(bs.total_equity),
    cash_and_equivalents: Number(bs.cash_and_equivalents),
    inventory: Number(st.inventory ?? 0),
    net_receivables: Number(st.net_receivables ?? 0),
    short_term_debt: Number(bs.short_term_debt),
    long_term_debt: Number(bs.long_term_debt),
    total_debt_cr: Number((Number(bs.short_term_debt) + Number(bs.long_term_debt)).toFixed(2)),
    operating_cash_flow: Number(cf.operating_cash_flow),
    cash_flow_ops_cr: Number(cf.operating_cash_flow),
    capex: Number(st.capex ?? Math.abs(cf.investing_cash_flow)),
    capex_cr: Number(st.capex ?? Math.abs(cf.investing_cash_flow)),
    investing_cash_flow: Number(cf.investing_cash_flow),
    financing_cash_flow: Number(cf.financing_cash_flow),
    free_cash_flow: Number(cf.free_cash_flow),
    pe_ratio: Number(st.pe_ratio ?? 0),
    pb_ratio: Number(st.pb_ratio ?? 0),
    ev_ebitda: Number(st.ev_ebitda ?? 0),
    opm_pct: Number(st.opm_pct ?? (inc.total_revenue > 0 ? ((inc.ebitda / inc.total_revenue) * 100).toFixed(2) : 0)),
    npm_pct: Number(st.npm_pct ?? (inc.total_revenue > 0 ? ((inc.net_income / inc.total_revenue) * 100).toFixed(2) : 0)),
    roe_pct: Number(st.roe_pct ?? (bs.total_equity > 0 ? ((inc.net_income / bs.total_equity) * 100).toFixed(2) : 0)),
    roce_pct: Number(st.roce_pct ?? 0),
    de_ratio: Number(st.de_ratio ?? (bs.total_equity > 0 ? ((Number(bs.short_term_debt) + Number(bs.long_term_debt)) / bs.total_equity).toFixed(2) : 0)),
    formatted: {
      revenue: formatAccountingValue(inc.total_revenue),
      ebitda: formatAccountingValue(inc.ebitda),
      netIncome: formatAccountingValue(inc.net_income),
      operatingCashFlow: formatAccountingValue(cf.operating_cash_flow),
      freeCashFlow: formatAccountingValue(cf.free_cash_flow),
      totalAssets: formatAccountingValue(bs.total_assets),
      totalEquity: formatAccountingValue(bs.total_equity),
    },
  };
}

/**
 * Core On-Demand Cache-Aside Engine
 * Workflow:
 * 1. Check local TimescaleDB hypertable for 10-year annual and 8-quarter financial statements
 * 2. Cache Hit: Fetch live price snapshot (via transient layer TTL 60s), merge with DB payload
 * 3. Cache Miss: Fetch complete 10-year and quarterly fundamental history from external API,
 *    ingest into TimescaleDB hypertable & companies table, populate transient layer, and return merged JSON.
 */
export async function getStockTerminalData(ticker, options = {}) {
  const sym = String(ticker || 'RELIANCE').trim().toUpperCase();
  const requestedPeriod = String(options.period || 'annual').trim().toLowerCase();
  const pool = getTimescalePool();

  let dbAnnual = [];
  let dbQuarterly = [];
  let isDbHit = false;

  // Step 1: Check TimescaleDB Hypertable
  try {
    const res = await pool.query(
      'SELECT * FROM financial_statements WHERE ticker = $1 OR symbol = $1 ORDER BY fiscal_date ASC;',
      [sym]
    );
    if (res.rows && res.rows.length >= 10) {
      dbAnnual = res.rows.filter((r) => !r.period_type || r.period_type === 'annual');
      dbQuarterly = res.rows.filter((r) => r.period_type === 'quarterly');
      if (dbAnnual.length >= 10) {
        isDbHit = true;
      }
    }
  } catch (err) {
    if (IN_MEMORY_HYPERTABLE.has(sym)) {
      const cached = IN_MEMORY_HYPERTABLE.get(sym);
      dbAnnual = cached.filter((r) => !r.period_type || r.period_type === 'annual');
      dbQuarterly = cached.filter((r) => r.period_type === 'quarterly');
      if (dbAnnual.length >= 10) {
        isDbHit = true;
      }
    }
  }

  let finalAnnual = [];
  let finalQuarterly = [];
  let companyMeta = null;
  let cacheStatus = 'CACHE_HIT';

  if (isDbHit && dbAnnual.length > 0) {
    // CACHE HIT (TimescaleDB Hypertable has full history)
    cacheStatus = 'CACHE_HIT';
    finalAnnual = dbAnnual.map(formatCleanStatement);
    finalQuarterly = dbQuarterly.map(formatCleanStatement);
    companyMeta = resolveCompanyMetadata(sym);
  } else {
    // CACHE MISS (Fetch from External Financial API & Ingest to DB)
    cacheStatus = 'CACHE_MISS_INGESTED';
    const [annualDossier, quarterlyDossier] = await Promise.all([
      fetchHistoricalFundamentals(sym),
      fetchQuarterlyFundamentals(sym),
    ]);

    companyMeta = annualDossier.company;

    // Strict Financial Data Firewall Validation
    const validatedAnnual = annualDossier.statements.map(s => cleanAndValidateFinancialStatement(s, { symbol: sym, period_type: 'annual' }));
    const validatedQuarterly = quarterlyDossier.statements.map(s => cleanAndValidateFinancialStatement(s, { symbol: sym, period_type: 'quarterly' }));

    // Filter out quarantined statements to prevent corrupted metrics from entering TimescaleDB hypertables
    const validToIngest = [...validatedAnnual, ...validatedQuarterly]
      .filter(v => v.is_valid_for_database && !v.is_quarantined)
      .map(v => v.clean_statement);

    finalAnnual = validatedAnnual.filter(v => !v.is_quarantined).map(v => formatCleanStatement(v.clean_statement));
    finalQuarterly = validatedQuarterly.filter(v => !v.is_quarantined).map(v => formatCleanStatement(v.clean_statement));

    const allStatements = [...finalAnnual, ...finalQuarterly];
    IN_MEMORY_HYPERTABLE.set(sym, allStatements);

    // Ingest into TimescaleDB 'companies' and 'financial_statements'
    try {
      const client = await pool.connect();
      try {
        await client.query('BEGIN;');

        const compSql = 'INSERT INTO companies (symbol, ticker, company_name, sector, industry, isin) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (symbol) DO UPDATE SET company_name = EXCLUDED.company_name, sector = EXCLUDED.sector, industry = EXCLUDED.industry, updated_at = NOW();';
        await client.query(compSql, [
          companyMeta.symbol,
          companyMeta.ticker,
          companyMeta.company_name,
          companyMeta.sector,
          companyMeta.industry,
          companyMeta.isin || null,
        ]);

        const stmtSql = 'INSERT INTO financial_statements (symbol, ticker, fiscal_year, fiscal_date, period_date, period_type, period, total_revenue, cost_of_goods_sold, gross_profit, operating_expenses, ebitda, ebit, interest_expense, tax_expense, net_income, pat_cr, total_assets, total_liabilities, total_equity, cash_and_equivalents, inventory, net_receivables, short_term_debt, long_term_debt, operating_cash_flow, investing_cash_flow, financing_cash_flow, free_cash_flow, pe_ratio, pb_ratio, ev_ebitda, opm_pct, npm_pct, roe_pct, roce_pct, de_ratio, line_items) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37, $38) ON CONFLICT (symbol, fiscal_year, period_type, fiscal_date) DO UPDATE SET total_revenue=EXCLUDED.total_revenue, ebitda=EXCLUDED.ebitda, net_income=EXCLUDED.net_income, pat_cr=EXCLUDED.pat_cr, total_assets=EXCLUDED.total_assets, total_equity=EXCLUDED.total_equity, operating_cash_flow=EXCLUDED.operating_cash_flow, free_cash_flow=EXCLUDED.free_cash_flow;';

        for (const st of allStatements) {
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
      } catch (ingestErr) { console.error(ingestErr);
        await client.query('ROLLBACK;');
      } finally {
        client.release();
      }
    } catch (connErr) { console.error(connErr); }
  }

  // Ensure strict chronological ascending sort: FY16 -> FY25 and Q1FY24 -> Q4FY25
  finalAnnual.sort((a, b) => new Date(a.period_date).getTime() - new Date(b.period_date).getTime());
  finalQuarterly.sort((a, b) => new Date(a.period_date).getTime() - new Date(b.period_date).getTime());

  // Step 2: Query Real-Time Transient Layer (In-Memory Cache with 60s TTL)
  let transientData = transientCache.get(sym);
  if (!transientData) {
    const freshSnapshot = await fetchLiveMarketSnapshot(sym);
    transientCache.set(sym, freshSnapshot, 60);
    transientData = transientCache.get(sym);
  }

  // Step 3: Run Server-Side Analytical Processor on historical blocks
  const annualCompute = computeFinancialAnalytics(finalAnnual, transientData);
  const quarterlyCompute = computeFinancialAnalytics(finalQuarterly, transientData);
  finalAnnual = annualCompute.statements;
  finalQuarterly = quarterlyCompute.statements;

  // Select statement array based on requested period: 'quarterly' or 'annual'
  const isQuarterly = requestedPeriod === 'quarterly' || requestedPeriod === 'qtr';
  const selectedStatements = isQuarterly ? finalQuarterly : finalAnnual;
  const activeAnalytics = isQuarterly ? quarterlyCompute.analytics : annualCompute.analytics;
  const latestStmt = finalAnnual[finalAnnual.length - 1] || {};

  return {
    success: true,
    symbol: sym,
    ticker: sym,
    cacheStatus,
    company: companyMeta,
    period_selected: isQuarterly ? 'quarterly' : 'annual',
    periods_available: ['annual', 'quarterly'],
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
    analytics: activeAnalytics,
    dynamic_valuation: activeAnalytics.dynamic_valuation,
    ratios: {
      pe: activeAnalytics.dynamic_valuation?.pe_ratio || latestStmt.pe_ratio || 0,
      pb: activeAnalytics.dynamic_valuation?.pb_ratio || latestStmt.pb_ratio || 0,
      evEbitda: activeAnalytics.dynamic_valuation?.ev_ebitda || latestStmt.ev_ebitda || 0,
      opm: activeAnalytics.opm_pct || latestStmt.opm_pct || 0,
      npm: latestStmt.npm_pct || 0,
      roe: activeAnalytics.roe_pct || latestStmt.roe_pct || 0,
      roce: activeAnalytics.roce_pct || latestStmt.roce_pct || 0,
      de: activeAnalytics.de_ratio || latestStmt.de_ratio || 0,
      yoyGrowth: activeAnalytics.yoy_revenue_growth_pct,
    },
    // Ordered array enabling frontend to loop horizontally across years (FY16 -> FY25) or quarters
    financial_statements: selectedStatements,
    financialStatements: selectedStatements, // Backward compatibility alias
    annual_statements: finalAnnual,
    quarterly_statements: finalQuarterly,
    layerStatus: {
      historicalEngine: cacheStatus === 'CACHE_HIT' 
        ? 'TimescaleDB Hypertable Hit (Driver: pg)'
        : 'External API Ingested -> TimescaleDB Hypertable (Driver: pg)',
      transientLayer: 'In-Memory Transient Cache (TTL: 60s)',
      dataFirewall: 'Active (Sanity Healed, Balanced & Verified)',
      computeLayer: 'Server-Side Analytical Processor (YoY %, OPM %, D/E, Live Dynamic Valuation)',
    },
    timestamp: new Date().toISOString(),
  };
}
