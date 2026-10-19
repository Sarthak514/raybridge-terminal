-- ============================================================================
-- RAYBRIDGE INSTITUTIONAL TERMINAL v19.0
-- TimescaleDB & PostgreSQL Production Schema DDL
-- Multi-Tier Storage: Relational Stock Metadata + Hypertables (10Y Statements,
-- Quarterly Results, Market Ticks) + SPLC Directed Counterparty Edges
-- ============================================================================

-- 1. Enable TimescaleDB Extension (if available in PostgreSQL instance)
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- 2. Core Relational Equities Registry Table
CREATE TABLE IF NOT EXISTS stocks (
    symbol VARCHAR(20) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    isin VARCHAR(20),
    exchange VARCHAR(10) DEFAULT 'NSE',
    sector_code VARCHAR(10) NOT NULL,
    sector_name VARCHAR(100) NOT NULL,
    industry VARCHAR(100),
    group_name VARCHAR(100) DEFAULT 'Indian Private Sector',
    listing_year INT DEFAULT 2010,
    is_distressed BOOLEAN DEFAULT false,
    prev_close NUMERIC(12, 2) DEFAULT 0,
    mcap_cr NUMERIC(15, 2) DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stocks_sector ON stocks(sector_code);
CREATE INDEX IF NOT EXISTS idx_stocks_group ON stocks(group_name);
CREATE INDEX IF NOT EXISTS idx_stocks_mcap ON stocks(mcap_cr DESC);

-- 3. Historical Financial Statements Hypertable (10-Year Annual Statements)
-- Partitioned by period_date with 1-year chunk intervals
CREATE TABLE IF NOT EXISTS financial_statements (
    period_date TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(20) NOT NULL REFERENCES stocks(symbol) ON DELETE CASCADE,
    statement_type VARCHAR(10) NOT NULL, -- 'PL', 'BS', 'CF', 'RATIOS', 'WC'
    fiscal_year VARCHAR(10) NOT NULL,   -- e.g. 'FY26', 'FY25'
    
    -- High-frequency statutory line items (in INR Crores)
    revenue_cr NUMERIC(15, 2) DEFAULT 0,
    ebitda_cr NUMERIC(15, 2) DEFAULT 0,     -- Can be negative (loss)
    pat_cr NUMERIC(15, 2) DEFAULT 0,        -- Can be negative (loss)
    pbt_cr NUMERIC(15, 2) DEFAULT 0,        -- Can be negative (loss)
    net_worth_cr NUMERIC(15, 2) DEFAULT 0,  -- Can be negative (equity deficit)
    total_debt_cr NUMERIC(15, 2) DEFAULT 0,
    cash_flow_ops_cr NUMERIC(15, 2) DEFAULT 0,
    capex_cr NUMERIC(15, 2) DEFAULT 0,
    
    -- Margins and Ratios
    opm_pct NUMERIC(8, 2) DEFAULT 0,
    npm_pct NUMERIC(8, 2) DEFAULT 0,
    roe_pct NUMERIC(8, 2) DEFAULT 0,
    roce_pct NUMERIC(8, 2) DEFAULT 0,
    pe_ratio NUMERIC(8, 2) DEFAULT 0,
    pb_ratio NUMERIC(8, 2) DEFAULT 0,
    de_ratio NUMERIC(8, 2) DEFAULT 0,
    
    -- Full line-item JSON payload for deep dive audits
    line_items JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    PRIMARY KEY (period_date, symbol, statement_type)
);

CREATE INDEX IF NOT EXISTS idx_fin_statements_sym ON financial_statements(symbol, statement_type, period_date DESC);

-- Convert to TimescaleDB Hypertable (1-year chunks) if Timescale extension is loaded
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'timescaledb') THEN
        PERFORM create_hypertable('financial_statements', by_range('period_date', INTERVAL '1 year'), if_not_exists => TRUE);
        
        -- Enable 90% Hypertable Compression
        ALTER TABLE financial_statements SET (
            timescaledb.compress,
            timescaledb.compress_segmentby = 'symbol, statement_type',
            timescaledb.compress_orderby = 'period_date DESC'
        );
        -- Compress statements older than 2 years automatically
        PERFORM add_compression_policy('financial_statements', INTERVAL '2 years', if_not_exists => TRUE);
    END IF;
END $$;

-- 4. Quarterly Results Hypertable (12-Quarter Historical Earning Statements)
-- Partitioned by quarter_date with 3-month chunk intervals
CREATE TABLE IF NOT EXISTS quarterly_results (
    quarter_date TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(20) NOT NULL REFERENCES stocks(symbol) ON DELETE CASCADE,
    quarter_label VARCHAR(10) NOT NULL, -- e.g. 'Q4FY26', 'Q3FY26'
    sales_cr NUMERIC(15, 2) DEFAULT 0,
    expenses_cr NUMERIC(15, 2) DEFAULT 0,
    ebitda_cr NUMERIC(15, 2) DEFAULT 0,
    opm_pct NUMERIC(8, 2) DEFAULT 0,
    other_income_cr NUMERIC(15, 2) DEFAULT 0,
    interest_cr NUMERIC(15, 2) DEFAULT 0,
    depreciation_cr NUMERIC(15, 2) DEFAULT 0,
    pbt_cr NUMERIC(15, 2) DEFAULT 0,
    tax_cr NUMERIC(15, 2) DEFAULT 0,
    pat_cr NUMERIC(15, 2) DEFAULT 0,
    npm_pct NUMERIC(8, 2) DEFAULT 0,
    eps NUMERIC(8, 2) DEFAULT 0,
    raw_material_cost_cr NUMERIC(15, 2) DEFAULT 0,
    employee_cost_cr NUMERIC(15, 2) DEFAULT 0,
    data JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    PRIMARY KEY (quarter_date, symbol)
);

CREATE INDEX IF NOT EXISTS idx_quarterly_sym ON quarterly_results(symbol, quarter_date DESC);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'timescaledb') THEN
        PERFORM create_hypertable('quarterly_results', by_range('quarter_date', INTERVAL '3 months'), if_not_exists => TRUE);
        ALTER TABLE quarterly_results SET (
            timescaledb.compress,
            timescaledb.compress_segmentby = 'symbol',
            timescaledb.compress_orderby = 'quarter_date DESC'
        );
        PERFORM add_compression_policy('quarterly_results', INTERVAL '1 year', if_not_exists => TRUE);
    END IF;
END $$;

-- 5. Market Ticks & OHLCV History Hypertable
-- Partitioned by time with 1-month chunk intervals (enables time_bucket() queries)
CREATE TABLE IF NOT EXISTS market_ticks_history (
    time TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(20) NOT NULL REFERENCES stocks(symbol) ON DELETE CASCADE,
    price NUMERIC(12, 2) NOT NULL,
    open_price NUMERIC(12, 2),
    high_price NUMERIC(12, 2),
    low_price NUMERIC(12, 2),
    close_price NUMERIC(12, 2),
    volume BIGINT DEFAULT 0,
    change_pct NUMERIC(8, 2) DEFAULT 0,
    source VARCHAR(50) DEFAULT 'NSE_LIVE',
    
    PRIMARY KEY (time, symbol)
);

CREATE INDEX IF NOT EXISTS idx_ticks_sym_time ON market_ticks_history(symbol, time DESC);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'timescaledb') THEN
        PERFORM create_hypertable('market_ticks_history', by_range('time', INTERVAL '1 month'), if_not_exists => TRUE);
        ALTER TABLE market_ticks_history SET (
            timescaledb.compress,
            timescaledb.compress_segmentby = 'symbol',
            timescaledb.compress_orderby = 'time DESC'
        );
        PERFORM add_compression_policy('market_ticks_history', INTERVAL '6 months', if_not_exists => TRUE);
    END IF;
END $$;

-- 6. Relational SPLC Corporate & Government Counterparties
CREATE TABLE IF NOT EXISTS corporate_counterparties_splc (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL REFERENCES stocks(symbol) ON DELETE CASCADE,
    counterparty_type VARCHAR(10) NOT NULL, -- 'SUPPLIER' or 'CUSTOMER'
    rank_num INT NOT NULL,
    counterparty_name VARCHAR(255) NOT NULL,
    role_description TEXT,
    share_pct NUMERIC(5, 2) DEFAULT 0,
    contract_terms VARCHAR(255),
    counterparty_ticker VARCHAR(20),
    filing_citation TEXT,
    origin_region VARCHAR(100),
    is_verified_filing BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_splc_sym_type ON corporate_counterparties_splc(symbol, counterparty_type, rank_num);

-- 7. Sector Benchmarks & Peer Aggregates Table
CREATE TABLE IF NOT EXISTS sector_benchmarks (
    sector_code VARCHAR(10) PRIMARY KEY,
    sector_name VARCHAR(100) NOT NULL,
    stock_count INT DEFAULT 0,
    median_pe NUMERIC(8, 2) DEFAULT 0,
    median_pb NUMERIC(8, 2) DEFAULT 0,
    median_opm NUMERIC(8, 2) DEFAULT 0,
    median_roe NUMERIC(8, 2) DEFAULT 0,
    median_de NUMERIC(8, 2) DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 8. TimescaleDB time_bucket() Analytical Views
-- ============================================================================

-- Monthly OHLCV Rollup View (demonstrating native TimescaleDB time_bucket)
CREATE OR REPLACE VIEW view_monthly_market_rollups AS
SELECT
    symbol,
    date_trunc('month', time) AS bucket_month,
    first(price, time) AS month_open,
    max(high_price) AS month_high,
    min(low_price) AS month_low,
    last(price, time) AS month_close,
    sum(volume) AS total_volume,
    avg(price) AS vwap
FROM market_ticks_history
GROUP BY symbol, date_trunc('month', time);
