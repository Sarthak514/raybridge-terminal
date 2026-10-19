-- ============================================================================
-- RAYBRIDGE INSTITUTIONAL TERMINAL - TIMESCALEDB / POSTGRESQL SCHEMA v19.0
-- High-Performance Core Relational Schema & Financial Statements Hypertables
-- Connecting strictly via node-postgres ('pg')
-- ============================================================================

-- 1. Enable TimescaleDB Extension if installed on PostgreSQL instance
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- 2. Companies Relational Table
-- Core structural metadata: symbol (PRIMARY KEY), ticker, company_name, sector, industry
CREATE TABLE IF NOT EXISTS companies (
    symbol VARCHAR(30) PRIMARY KEY,
    ticker VARCHAR(30) UNIQUE,
    company_name TEXT NOT NULL,
    sector TEXT,
    industry TEXT,
    isin VARCHAR(30),
    exchange VARCHAR(10) DEFAULT 'NSE',
    group_name VARCHAR(100) DEFAULT 'Mainboard Equities',
    listing_year INT DEFAULT 2010,
    is_distressed BOOLEAN DEFAULT false,
    prev_close NUMERIC(14, 2) DEFAULT 0,
    mcap_cr NUMERIC(16, 2) DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_companies_ticker ON companies(ticker);
CREATE INDEX IF NOT EXISTS idx_companies_sector ON companies(sector);
CREATE INDEX IF NOT EXISTS idx_companies_mcap ON companies(mcap_cr DESC);

-- 3. Granular Financial Statements Hypertable (10-Year Annual & Quarterly)
-- Partitioned by 'fiscal_date' (and tracking 'period_date')
CREATE TABLE IF NOT EXISTS financial_statements (
    symbol VARCHAR(30) NOT NULL REFERENCES companies(symbol) ON DELETE CASCADE,
    ticker VARCHAR(30) NOT NULL,
    fiscal_year VARCHAR(10) NOT NULL,
    fiscal_date TIMESTAMPTZ NOT NULL,
    period_date TIMESTAMPTZ NOT NULL,
    period_type VARCHAR(20) DEFAULT 'annual', -- 'quarterly' or 'annual'
    period VARCHAR(20) DEFAULT 'annual',

    -- Income Statement Items (in INR Crores)
    total_revenue NUMERIC(16, 2) DEFAULT 0,
    cost_of_goods_sold NUMERIC(16, 2) DEFAULT 0,
    gross_profit NUMERIC(16, 2) DEFAULT 0,
    operating_expenses NUMERIC(16, 2) DEFAULT 0,
    ebitda NUMERIC(16, 2) DEFAULT 0,             -- Can be negative (loss)
    ebit NUMERIC(16, 2) DEFAULT 0,               -- Can be negative (loss)
    interest_expense NUMERIC(16, 2) DEFAULT 0,
    tax_expense NUMERIC(16, 2) DEFAULT 0,
    net_income NUMERIC(16, 2) DEFAULT 0,         -- pat_cr (Can be negative)
    pat_cr NUMERIC(16, 2) DEFAULT 0,             -- alias for net_income

    -- Balance Sheet Items (in INR Crores)
    total_assets NUMERIC(16, 2) DEFAULT 0,
    total_liabilities NUMERIC(16, 2) DEFAULT 0,
    total_equity NUMERIC(16, 2) DEFAULT 0,       -- Can be negative (capital deficit)
    cash_and_equivalents NUMERIC(16, 2) DEFAULT 0,
    inventory NUMERIC(16, 2) DEFAULT 0,
    net_receivables NUMERIC(16, 2) DEFAULT 0,
    short_term_debt NUMERIC(16, 2) DEFAULT 0,
    long_term_debt NUMERIC(16, 2) DEFAULT 0,

    -- Cash Flow Items (in INR Crores)
    operating_cash_flow NUMERIC(16, 2) DEFAULT 0,
    investing_cash_flow NUMERIC(16, 2) DEFAULT 0,
    financing_cash_flow NUMERIC(16, 2) DEFAULT 0,
    free_cash_flow NUMERIC(16, 2) DEFAULT 0,

    -- Valuation Metrics & Derived Financial Ratios
    pe_ratio NUMERIC(10, 2) DEFAULT 0,
    pb_ratio NUMERIC(10, 2) DEFAULT 0,
    ev_ebitda NUMERIC(10, 2) DEFAULT 0,
    opm_pct NUMERIC(8, 2) DEFAULT 0,
    npm_pct NUMERIC(8, 2) DEFAULT 0,
    roe_pct NUMERIC(8, 2) DEFAULT 0,
    roce_pct NUMERIC(8, 2) DEFAULT 0,
    de_ratio NUMERIC(8, 2) DEFAULT 0,

    -- Detailed line-item JSON payload for deep dive Schedule III audits
    line_items JSONB DEFAULT '{}'::jsonb,
    raw_payload JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    PRIMARY KEY (symbol, fiscal_year, period_type, fiscal_date)
);

-- Efficient indexes on (ticker, fiscal_date DESC) and (symbol, fiscal_date DESC)
CREATE INDEX IF NOT EXISTS idx_fin_statements_ticker_date ON financial_statements (ticker, fiscal_date DESC);
CREATE INDEX IF NOT EXISTS idx_fin_statements_symbol_date ON financial_statements (symbol, fiscal_date DESC);
CREATE INDEX IF NOT EXISTS idx_fin_statements_period_date ON financial_statements (symbol, period_date DESC);

-- Convert to TimescaleDB Hypertable partitioned by 'fiscal_date' if TimescaleDB extension is available
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'timescaledb') THEN
        PERFORM create_hypertable('financial_statements', 'fiscal_date', if_not_exists => TRUE);
        
        -- Configure TimescaleDB chunk compression
        ALTER TABLE financial_statements SET (
            timescaledb.compress,
            timescaledb.compress_segmentby = 'symbol, period_type',
            timescaledb.compress_orderby = 'fiscal_date DESC'
        );
        PERFORM add_compression_policy('financial_statements', INTERVAL '2 years', if_not_exists => TRUE);
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Notice: TimescaleDB hypertable conversion deferred: %', SQLERRM;
END $$;
-- 4. Corporate SPLC Counterparties Relational Table
CREATE TABLE IF NOT EXISTS corporate_counterparties_splc (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(30) NOT NULL REFERENCES companies(symbol) ON DELETE CASCADE,
    ticker VARCHAR(30),
    counterparty_type VARCHAR(20) NOT NULL, -- 'SUPPLIER' or 'CUSTOMER'
    rank_num INT NOT NULL,
    counterparty_name VARCHAR(255) NOT NULL,
    role_description TEXT,
    share_pct NUMERIC(5, 2) DEFAULT 0,
    contract_terms VARCHAR(255),
    counterparty_ticker VARCHAR(30),
    filing_citation TEXT,
    origin_region VARCHAR(100),
    is_verified_filing BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_splc_sym_type ON corporate_counterparties_splc(symbol, counterparty_type, rank_num);

-- 5. Market Ticks & Real-time Trades Hypertable
CREATE TABLE IF NOT EXISTS market_ticks_history (
    time TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(30) NOT NULL REFERENCES companies(symbol) ON DELETE CASCADE,
    ticker VARCHAR(30),
    price NUMERIC(14, 2) NOT NULL,
    open_price NUMERIC(14, 2),
    high_price NUMERIC(14, 2),
    low_price NUMERIC(14, 2),
    close_price NUMERIC(14, 2),
    volume BIGINT DEFAULT 0,
    change_val NUMERIC(14, 2) DEFAULT 0,
    pct_change NUMERIC(8, 2) DEFAULT 0,
    source VARCHAR(50) DEFAULT 'LIVE_GATEWAY',
    PRIMARY KEY (time, symbol)
);

CREATE INDEX IF NOT EXISTS idx_ticks_sym_time ON market_ticks_history(symbol, time DESC);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'timescaledb') THEN
        PERFORM create_hypertable('market_ticks_history', 'time', if_not_exists => TRUE);
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Notice: TimescaleDB market ticks conversion deferred: %', SQLERRM;
END $$;
