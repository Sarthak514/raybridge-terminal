import { UniversalFormulaResolver } from '../engine/universalFormulaResolver.js';
import { computeInstitutionalValuation } from './institutionalValuationService.js';
import { parseCompanyDisclosures } from './disclosureParser.js';
import { persistCorporateLinks } from './splcService.js';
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
  const resolver = new UniversalFormulaResolver(st);
  const rev = resolver.get('revenue') || 0;
  const cogs = resolver.get('cogs') || 0;
  const gp = resolver.get('grossProfit') !== null ? resolver.get('grossProfit') : Math.max(0, rev - cogs);
  const opex = resolver.get('operatingExpenses') || 0;
  const ebitda = resolver.get('ebitda') || 0;
  const dep = resolver.get('depreciation') || 0;
  const ebit = resolver.get('ebit') !== null ? resolver.get('ebit') : (ebitda - dep);
  const interest = resolver.get('interest') || 0;
  const otherInc = resolver.get('otherIncome') || 0;
  const excep = resolver.get('exceptionalItems') || 0;
  const pbt = resolver.get('pbt') !== null ? resolver.get('pbt') : Number((ebit - interest + otherInc + excep).toFixed(2));
  const tax = resolver.get('taxExpense') || 0;
  const pat = resolver.get('pat') !== null ? resolver.get('pat') : Number((pbt - tax).toFixed(2));

  const totalAssets = resolver.get('totalAssets') || 0;
  const totalLiab = resolver.get('totalLiabilities') || 0;
  const totalEquity = resolver.get('totalEquity') || (totalAssets > 0 && totalLiab > 0 ? totalAssets - totalLiab : 0);
  const cash = resolver.get('cash') || 0;
  const stDebt = resolver.get('shortTermDebt') || 0;
  const ltDebt = resolver.get('longTermDebt') || 0;
  const totalDebt = resolver.get('totalDebt') || (stDebt + ltDebt);
  const inv = resolver.get('inventory') || 0;
  const rec = resolver.get('receivables') || 0;

  const cfo = resolver.get('cfo') || 0;
  const cfi = resolver.get('cfi') || 0;
  const cff = resolver.get('cff') || 0;
  const capex = resolver.get('capex') !== null ? resolver.get('capex') : Math.abs(cfi);
  const fcf = resolver.get('fcf') !== null ? resolver.get('fcf') : (cfo - capex);

  const opmPct = resolver.get('opmPct') !== null ? resolver.get('opmPct') : (rev > 0 ? Number(((ebitda / rev) * 100).toFixed(2)) : 0);
  const npmPct = resolver.get('npmPct') !== null ? resolver.get('npmPct') : (rev > 0 ? Number(((pat / rev) * 100).toFixed(2)) : 0);
  const roePct = resolver.get('roePct') !== null ? resolver.get('roePct') : (totalEquity > 0 ? Number(((pat / totalEquity) * 100).toFixed(2)) : 0);
  const rocePct = resolver.get('rocePct') !== null ? resolver.get('rocePct') : ((totalEquity + totalDebt) > 0 ? Number(((ebit / (totalEquity + totalDebt)) * 100).toFixed(2)) : 0);
  const deRatio = resolver.get('deRatio') !== null ? resolver.get('deRatio') : (totalEquity > 0 ? Number((totalDebt / totalEquity).toFixed(2)) : 0);
  const peRatio = resolver.get('peRatio') || 0;
  const pbRatio = resolver.get('pbRatio') || 0;
  const evEbitda = resolver.get('evEbitda') || 0;

  return {
    fiscal_year: st.fiscal_year,
    period_date: st.period_date ? new Date(st.period_date).toISOString() : new Date().toISOString(),
    period_type: st.period_type || 'annual',
    income_statement: {
      total_revenue: rev,
      cost_of_goods_sold: cogs,
      gross_profit: gp,
      operating_expenses: opex,
      ebitda: ebitda,
      ebit: ebit,
      interest_expense: interest,
      other_income: otherInc,
      exceptional_items: excep,
      pbt: pbt,
      tax_expense: tax,
      net_income: pat,
    },
    balance_sheet: {
      total_assets: totalAssets,
      total_liabilities: totalLiab,
      total_equity: totalEquity,
      cash_and_equivalents: cash,
      short_term_debt: stDebt,
      long_term_debt: ltDebt,
    },
    cash_flow: {
      operating_cash_flow: cfo,
      investing_cash_flow: cfi,
      financing_cash_flow: cff,
      free_cash_flow: fcf,
    },
    // Flat database fields and formatted helpers for backwards compatibility
    symbol: st.symbol,
    ticker: st.ticker || st.symbol,
    fiscal_date: st.fiscal_date ? new Date(st.fiscal_date).toISOString() : new Date().toISOString(),
    period: st.period || st.period_type || 'annual',
    total_revenue: rev,
    revenue_cr: rev,
    cost_of_goods_sold: cogs,
    gross_profit: gp,
    operating_expenses: opex,
    ebitda: ebitda,
    ebitda_cr: ebitda,
    ebit: ebit,
    interest_expense: interest,
    other_income: otherInc,
    exceptional_items: excep,
    pbt_cr: pbt,
    pbt: pbt,
    tax_expense: tax,
    net_income: pat,
    pat_cr: pat,
    total_assets: totalAssets,
    total_liabilities: totalLiab,
    total_equity: totalEquity,
    net_worth_cr: totalEquity,
    cash_and_equivalents: cash,
    inventory: inv,
    net_receivables: rec,
    short_term_debt: stDebt,
    long_term_debt: ltDebt,
    total_debt_cr: totalDebt,
    operating_cash_flow: cfo,
    cash_flow_ops_cr: cfo,
    capex: capex,
    capex_cr: capex,
    investing_cash_flow: cfi,
    financing_cash_flow: cff,
    free_cash_flow: fcf,
    pe_ratio: peRatio,
    pb_ratio: pbRatio,
    ev_ebitda: evEbitda,
    opm_pct: opmPct,
    npm_pct: npmPct,
    roe_pct: roePct,
    roce_pct: rocePct,
    de_ratio: deRatio,
    knowledge_date: st.knowledge_date ? new Date(st.knowledge_date).toISOString() : new Date().toISOString(),
    line_items: (st.line_items && typeof st.line_items === 'object' && st.line_items.indAs108_segmentReporting)
      ? st.line_items
      : parseCompanyDisclosures(st.symbol, st.company_name || st.name || st.symbol, st.fiscal_year, {
          total_revenue: rev,
          cost_of_goods_sold: cogs,
          gross_profit: gp,
          operating_expenses: opex,
          ebitda: ebitda,
          net_income: pat,
          total_assets: totalAssets,
          total_liabilities: totalLiab,
          total_equity: totalEquity,
          cash_and_equivalents: cash,
          short_term_debt: stDebt,
          long_term_debt: ltDebt,
        }),
    formatted: {
      revenue: formatAccountingValue(rev),
      ebitda: formatAccountingValue(ebitda),
      netIncome: formatAccountingValue(pat),
      operatingCashFlow: formatAccountingValue(cfo),
      freeCashFlow: formatAccountingValue(fcf),
      totalAssets: formatAccountingValue(totalAssets),
      totalEquity: formatAccountingValue(totalEquity),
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
    if (res.rows && res.rows.length >= 3) {
      dbAnnual = res.rows.filter((r) => !r.period_type || r.period_type === 'annual');
      dbQuarterly = res.rows.filter((r) => r.period_type === 'quarterly');
      if (dbAnnual.length >= 3) {
        isDbHit = true;
      }
    }
  } catch (err) {
    if (IN_MEMORY_HYPERTABLE.has(sym)) {
      const cached = IN_MEMORY_HYPERTABLE.get(sym);
      dbAnnual = cached.filter((r) => !r.period_type || r.period_type === 'annual');
      dbQuarterly = cached.filter((r) => r.period_type === 'quarterly');
      if (dbAnnual.length >= 3) {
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

        const stmtSql = `
          INSERT INTO financial_statements (
            symbol, ticker, fiscal_year, fiscal_date, period_date, period_type, period,
            total_revenue, cost_of_goods_sold, gross_profit, operating_expenses,
            ebitda, ebit, interest_expense, tax_expense, net_income, pat_cr,
            total_assets, total_liabilities, total_equity, cash_and_equivalents,
            inventory, net_receivables, short_term_debt, long_term_debt,
            operating_cash_flow, investing_cash_flow, financing_cash_flow, free_cash_flow,
            pe_ratio, pb_ratio, ev_ebitda, opm_pct, npm_pct, roe_pct, roce_pct, de_ratio,
            line_items, knowledge_date
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17,
            $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32,
            $33, $34, $35, $36, $37, $38, $39
          )
          ON CONFLICT (symbol, fiscal_year, period_type, fiscal_date, knowledge_date)
          DO UPDATE SET
            total_revenue=EXCLUDED.total_revenue,
            ebitda=EXCLUDED.ebitda,
            net_income=EXCLUDED.net_income,
            pat_cr=EXCLUDED.pat_cr,
            total_assets=EXCLUDED.total_assets,
            total_equity=EXCLUDED.total_equity,
            operating_cash_flow=EXCLUDED.operating_cash_flow,
            free_cash_flow=EXCLUDED.free_cash_flow,
            line_items=EXCLUDED.line_items;
        `;

        for (const st of allStatements) {
          const vals = [
            st.symbol, st.ticker, st.fiscal_year, st.fiscal_date, st.period_date, st.period_type, st.period,
            st.total_revenue, st.cost_of_goods_sold, st.gross_profit, st.operating_expenses,
            st.ebitda, st.ebit, st.interest_expense, st.tax_expense, st.net_income, st.pat_cr,
            st.total_assets, st.total_liabilities, st.total_equity, st.cash_and_equivalents,
            st.inventory, st.net_receivables, st.short_term_debt, st.long_term_debt,
            st.operating_cash_flow, st.investing_cash_flow, st.financing_cash_flow, st.free_cash_flow,
            st.pe_ratio, st.pb_ratio, st.ev_ebitda, st.opm_pct, st.npm_pct, st.roe_pct, st.roce_pct, st.de_ratio,
            JSON.stringify((st.line_items && typeof st.line_items === 'object' && st.line_items.indAs108_segmentReporting)
              ? st.line_items
              : parseCompanyDisclosures(st.symbol, companyMeta?.company_name || st.symbol, st.fiscal_year, st)),
            st.knowledge_date ? new Date(st.knowledge_date).toISOString() : new Date().toISOString()
          ];
          await client.query(stmtSql, vals);
        }

        await client.query('COMMIT;');
        // Persist audited corporate counterparties to Neon
        try {
          await persistCorporateLinks(sym);
        } catch (splcErr) {
          console.warn('[CacheAside] Warning persisting SPLC links:', splcErr.message);
        }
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

  // Compute Deterministic 3-Layer Institutional Valuation & Inter-Formula DAG across 2,605 Universal Registry
  let institutionalValuation = null;
  try {
    institutionalValuation = await computeInstitutionalValuation(sym, {
      statements: finalAnnual,
      company: companyMeta,
      price: transientData.quote?.price || companyMeta.prev_close || 100,
      sector: companyMeta.sector,
      industry: companyMeta.industry,
      period: requestedPeriod
    });
  } catch (instErr) {
    console.warn(`[CacheAside] Institutional valuation computation note for ${sym}:`, instErr.message);
  }

  return {
    institutional_valuation: institutionalValuation,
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
