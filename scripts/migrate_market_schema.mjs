import pg from 'pg';
import path from 'path';

try {
  process.loadEnvFile('.env');
} catch (e) {}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    console.log('[MIGRATION] 1. Creating separate Market Data table: market_quotes_latest...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS market_quotes_latest (
        symbol VARCHAR(32) PRIMARY KEY,
        ticker VARCHAR(32),
        price NUMERIC(14, 4),
        open_price NUMERIC(14, 4),
        high_price NUMERIC(14, 4),
        low_price NUMERIC(14, 4),
        prev_close NUMERIC(14, 4),
        volume BIGINT,
        change_val NUMERIC(14, 4),
        pct_change NUMERIC(8, 4),
        shares_outstanding NUMERIC(18, 4),
        market_cap_cr NUMERIC(18, 4),
        adjustment_factor NUMERIC(8, 4) DEFAULT 1.0,
        source VARCHAR(128) DEFAULT 'Upstox Live API v2',
        is_live BOOLEAN DEFAULT false,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    console.log('[MIGRATION] 2. Creating Database View: v_latest_statutory_fundamentals...');
    await client.query(`
      CREATE OR REPLACE VIEW v_latest_statutory_fundamentals AS
      SELECT DISTINCT ON (symbol)
        symbol,
        ticker,
        fiscal_year,
        fiscal_quarter,
        report_nature,
        period_date,
        total_revenue AS revenue_cr,
        net_income AS pat_cr,
        total_assets AS total_assets_cr,
        total_liabilities AS total_liabilities_cr,
        operating_cash_flow AS cfo_cr,
        line_items,
        dimensional_segments,
        supply_chain_network,
        metadata,
        created_at AS filing_extracted_at
      FROM corporate_statutory_filings
      WHERE (fiscal_quarter = 'ANNUAL' OR fiscal_quarter IS NULL OR period_type = 'annual')
      ORDER BY symbol, fiscal_year DESC, period_date DESC;
    `);

    console.log('[MIGRATION] 3. Creating Database View: v_company_valuation_cross (Clean separation where fundamentals and market price interface)...');
    await client.query(`
      CREATE OR REPLACE VIEW v_company_valuation_cross AS
      SELECT
        c.symbol,
        c.company_name,
        c.sector,
        c.industry,
        c.isin,
        -- Market Data Service Layer
        mq.price AS live_cmp,
        mq.change_val AS price_change,
        mq.pct_change AS price_pct_change,
        mq.volume AS live_volume,
        mq.source AS market_data_source,
        mq.is_live AS is_market_live,
        mq.updated_at AS price_timestamp,
        -- XBRL Extractor Service Layer
        f.fiscal_year AS latest_fiscal_year,
        f.report_nature AS report_nature,
        f.revenue_cr,
        f.pat_cr,
        f.total_assets_cr,
        f.total_liabilities_cr,
        (f.total_assets_cr - f.total_liabilities_cr) AS net_worth_cr,
        f.cfo_cr,
        f.filing_extracted_at,
        -- Cross-Cutting Computed Metrics (Evaluated at the interface)
        COALESCE(mq.shares_outstanding, (f.metadata->>'sharesOutstanding')::numeric, 1.0) AS shares_outstanding_cr,
        ROUND((COALESCE(mq.price, 0) * COALESCE(mq.shares_outstanding, (f.metadata->>'sharesOutstanding')::numeric, 1.0)), 2) AS dynamic_mcap_cr,
        CASE
          WHEN f.pat_cr > 0 AND mq.price > 0 THEN
            ROUND((COALESCE(mq.price, 0) * COALESCE(mq.shares_outstanding, (f.metadata->>'sharesOutstanding')::numeric, 1.0)) / f.pat_cr, 2)
          ELSE NULL
        END AS dynamic_pe_ratio,
        CASE
          WHEN (f.total_assets_cr - f.total_liabilities_cr) > 0 AND mq.price > 0 THEN
            ROUND((COALESCE(mq.price, 0) * COALESCE(mq.shares_outstanding, (f.metadata->>'sharesOutstanding')::numeric, 1.0)) / (f.total_assets_cr - f.total_liabilities_cr), 2)
          ELSE NULL
        END AS dynamic_pb_ratio,
        ROUND(
          COALESCE(mq.price, 0) * COALESCE(mq.shares_outstanding, (f.metadata->>'sharesOutstanding')::numeric, 1.0)
          + COALESCE(f.total_liabilities_cr, 0),
          2
        ) AS dynamic_ev_cr,
        CASE
          WHEN f.revenue_cr > 0 AND mq.price > 0 THEN
            ROUND(
              (COALESCE(mq.price, 0) * COALESCE(mq.shares_outstanding, (f.metadata->>'sharesOutstanding')::numeric, 1.0) + COALESCE(f.total_liabilities_cr, 0))
              / NULLIF(GREATEST(1.0, COALESCE(f.pat_cr * 1.5, f.revenue_cr * 0.15, 1.0)), 0),
              2
            )
          ELSE NULL
        END AS dynamic_ev_ebitda
      FROM companies c
      LEFT JOIN v_latest_statutory_fundamentals f ON c.symbol = f.symbol
      LEFT JOIN market_quotes_latest mq ON c.symbol = mq.symbol;
    `);

    await client.query('COMMIT;');
    console.log('[MIGRATION] Migration completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK;');
    console.error('[MIGRATION] Migration error:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
