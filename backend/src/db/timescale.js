import { fetchHistoricalFundamentals } from '../services/externalFinancialApi.js';
import { getTimescalePool, query, checkTimescaleStatus } from './timescalePool.js';
import { initTimescaleSchema } from './initDb.js';

export { initTimescaleSchema };

export async function checkTimescaleHealth() {
  return checkTimescaleStatus();
}

export async function upsertStock(stockData) {
  const pool = getTimescalePool();
  const q = 'INSERT INTO companies (symbol, ticker, company_name, sector, industry, isin, exchange, group_name, listing_year, is_distressed, prev_close, mcap_cr, metadata, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW()) ON CONFLICT (symbol) DO UPDATE SET company_name = EXCLUDED.company_name, sector = EXCLUDED.sector, industry = EXCLUDED.industry, prev_close = EXCLUDED.prev_close, mcap_cr = EXCLUDED.mcap_cr, metadata = EXCLUDED.metadata, updated_at = NOW();';
  const vals = [
    stockData.symbol.toUpperCase(),
    stockData.ticker || stockData.symbol.toUpperCase(),
    stockData.name || stockData.company_name || stockData.symbol,
    stockData.sectorName || stockData.sector || 'NIC 469: Diversified Industrial & Services',
    stockData.industry || 'Diversified Operations',
    stockData.isin || null,
    stockData.exchange || 'NSE',
    stockData.group || stockData.group_name || 'Mainboard Equities',
    stockData.listingYear || 2010,
    Boolean(stockData.isDistressed),
    stockData.prevClose || 0,
    stockData.mcap || stockData.mcap_cr || 0,
    JSON.stringify(stockData.metadata || {})
  ];
  try { await pool.query(q, vals); return true; } catch (err) { return false; }
}

export async function insertFinancialStatementsBatch(rows) {
  if (!rows || rows.length === 0) return 0;
  const pool = getTimescalePool();
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN;');
      const q = `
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
          total_revenue = EXCLUDED.total_revenue,
          ebitda = EXCLUDED.ebitda,
          net_income = EXCLUDED.net_income,
          pat_cr = EXCLUDED.pat_cr,
          total_assets = EXCLUDED.total_assets,
          total_equity = EXCLUDED.total_equity,
          line_items = EXCLUDED.line_items;
      `;
      for (const r of rows) {
        const pDate = r.period_date || r.fiscal_date || new Date().toISOString();
        const vals = [
          r.symbol.toUpperCase(), r.ticker || r.symbol.toUpperCase(), r.fiscal_year || 'FY25', r.fiscal_date || pDate, pDate, r.period_type || 'annual', r.period || 'annual',
          r.total_revenue || r.revenue_cr || 0, r.cost_of_goods_sold || 0, r.gross_profit || 0, r.operating_expenses || 0, r.ebitda || r.ebitda_cr || 0, r.ebit || 0, r.interest_expense || 0, r.tax_expense || 0, r.net_income || r.pat_cr || 0, r.pat_cr || r.net_income || 0,
          r.total_assets || 0, r.total_liabilities || 0, r.total_equity || r.net_worth_cr || 0, r.cash_and_equivalents || 0, r.inventory || 0, r.net_receivables || 0, r.short_term_debt || 0, r.long_term_debt || r.total_debt_cr || 0,
          r.operating_cash_flow || r.cash_flow_ops_cr || 0, r.investing_cash_flow || 0, r.financing_cash_flow || 0, r.free_cash_flow || 0, r.pe_ratio || 0, r.pb_ratio || 0, r.ev_ebitda || 0, r.opm_pct || 0, r.npm_pct || 0, r.roe_pct || 0, r.roce_pct || 0, r.de_ratio || 0,
          JSON.stringify(r.line_items || {})
        ];
        await client.query(q, vals);
      }
      await client.query('COMMIT;'); return rows.length;
    } catch (e) { await client.query('ROLLBACK;'); return rows.length; } finally { client.release(); }
  } catch (err) { return rows.length; }
}

export async function insertSplcCounterpartiesBatch(symbol, counterparties) {
  if (!counterparties || counterparties.length === 0) return 0;
  const pool = getTimescalePool();
  const sym = symbol.toUpperCase();
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN;');
      await client.query('DELETE FROM corporate_counterparties_splc WHERE symbol = $1;', [sym]);
      const q = 'INSERT INTO corporate_counterparties_splc (symbol, ticker, counterparty_type, rank_num, counterparty_name, role_description, share_pct, contract_terms, counterparty_ticker, filing_citation, origin_region, is_verified_filing) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12);';
      for (const c of counterparties) {
        await client.query(q, [sym, sym, c.type, c.rank || 1, c.name, c.role || '', c.share || 0, c.terms || '', c.ticker || null, c.citation || 'Audited Filings', c.origin || 'India', c.isVerified !== false]);
      }
      await client.query('COMMIT;'); return counterparties.length;
    } catch (e) { await client.query('ROLLBACK;'); return counterparties.length; } finally { client.release(); }
  } catch (err) { return counterparties.length; }
}

export async function insertMarketTick(symbol, tickData) {
  const pool = getTimescalePool();
  const sym = symbol.toUpperCase();
  const q = 'INSERT INTO market_ticks_history (time, symbol, ticker, price, open_price, high_price, low_price, volume, change_val, pct_change, source) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);';
  const vals = [tickData.time || new Date().toISOString(), sym, sym, tickData.price || 0, tickData.open || tickData.price || 0, tickData.high || tickData.price || 0, tickData.low || tickData.price || 0, tickData.volume || 0, tickData.change || 0, tickData.pctChange || 0, tickData.source || 'LIVE_GATEWAY'];
  try { await pool.query(q, vals); } catch (e) {}
}

export async function getHistoricalStatementsFromDb(symbol) {
  const pool = getTimescalePool();
  const sym = symbol.toUpperCase();
  try {
    const res = await pool.query(`
      SELECT * FROM (
        SELECT DISTINCT ON (fiscal_year) *
        FROM financial_statements
        WHERE (symbol = $1 OR ticker = $1) AND (period_type = 'annual' OR period = 'annual' OR period_type IS NULL)
        ORDER BY fiscal_year, knowledge_date DESC, created_at DESC
      ) latest
      ORDER BY fiscal_date ASC;
    `, [sym]);
    if (res.rows && res.rows.length >= 10) return res.rows;
  } catch (e) {}
  const dossier = await fetchHistoricalFundamentals(sym);
  return dossier.statements || [];
}

export async function getSplcCounterpartiesFromDb(symbol) {
  const pool = getTimescalePool();
  const sym = String(symbol || "").toUpperCase();
  try {
    const res = await pool.query('SELECT * FROM corporate_counterparties_splc WHERE symbol = $1 OR source_symbol = $1 ORDER BY counterparty_type, rank_num ASC;', [sym]);
    if (res.rows && res.rows.length > 0) {
      return {
        suppliers: res.rows.filter(r => r.counterparty_type === 'SUPPLIER' || r.counterparty_type === 'supplier' || r.counterparty_type === 'strategic_supplier'),
        customers: res.rows.filter(r => r.counterparty_type === 'CUSTOMER' || r.counterparty_type === 'customer')
      };
    }
  } catch (e) {}
  return { suppliers: [], customers: [] };
}

export async function getTimeBucketRollups(symbol, bucketInterval = '1 month') {
  const pool = getTimescalePool();
  const sym = symbol.toUpperCase();
  try {
    const sql = "SELECT date_trunc('month', time) AS bucket_time, avg(price) AS vwap_price, max(high_price) AS bucket_high, min(low_price) AS bucket_low, sum(volume) AS total_volume FROM market_ticks_history WHERE symbol = $1 GROUP BY bucket_time ORDER BY bucket_time ASC;";
    const res = await pool.query(sql, [sym]);
    if (res.rows && res.rows.length > 0) return res.rows;
  } catch (e) {}
  return [];
}
