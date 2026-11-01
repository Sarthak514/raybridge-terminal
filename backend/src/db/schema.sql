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

-- 3. Bi-Temporal Granular Financial Statements Hypertable (Point-In-Time Audit Trailing)
-- Partitioned by 'fiscal_date' with 'knowledge_date' for restatement lineage
CREATE TABLE IF NOT EXISTS financial_statements (
    symbol VARCHAR(30) NOT NULL REFERENCES companies(symbol) ON DELETE CASCADE,
    ticker VARCHAR(30) NOT NULL,
    fiscal_year VARCHAR(10) NOT NULL,
    fiscal_date TIMESTAMPTZ NOT NULL,
    period_date TIMESTAMPTZ NOT NULL,
    period_type VARCHAR(20) DEFAULT 'annual', -- 'quarterly' or 'annual'
    period VARCHAR(20) DEFAULT 'annual',

    -- Temporal Auditing Dimension (Point-in-Time Accounting Lineage)
    knowledge_date TIMESTAMPTZ DEFAULT NOW(),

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

    -- Detailed line-item JSON payload for deep dive Schedule III audits (Never empty '{}')
    line_items JSONB NOT NULL DEFAULT '{}'::jsonb,
    raw_payload JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    PRIMARY KEY (symbol, fiscal_year, period_type, fiscal_date, knowledge_date)
);

-- Efficient bi-temporal indexes
CREATE INDEX IF NOT EXISTS idx_fin_statements_bitemporal ON financial_statements (symbol, fiscal_year, period_type, knowledge_date DESC);
CREATE INDEX IF NOT EXISTS idx_fin_statements_ticker_bitemporal ON financial_statements (ticker, fiscal_year, period_type, knowledge_date DESC);
CREATE INDEX IF NOT EXISTS idx_fin_statements_period_date ON financial_statements (symbol, period_date DESC);

-- 4. Corporate SPLC Counterparties Relational Table (Explicit Real-World Corporate Linkages)
CREATE TABLE IF NOT EXISTS corporate_counterparties_splc (
    id SERIAL PRIMARY KEY,
    source_symbol VARCHAR(30) NOT NULL REFERENCES companies(symbol) ON DELETE CASCADE,
    target_company_name TEXT NOT NULL,
    counterparty_type VARCHAR(20) NOT NULL, -- 'supplier', 'customer', or 'competitor'
    revenue_dependency_pct NUMERIC(6, 2),   -- NULL if undisclosed in statutory text narratives
    raw_materials_profile JSONB DEFAULT '{}'::jsonb,
    verification_source TEXT NOT NULL,
    -- Legacy compatibility columns
    symbol VARCHAR(30),
    ticker VARCHAR(30),
    rank_num INT DEFAULT 1,
    counterparty_name VARCHAR(255),
    role_description TEXT,
    share_pct NUMERIC(5, 2),
    contract_terms VARCHAR(255),
    counterparty_ticker VARCHAR(30),
    filing_citation TEXT,
    origin_region VARCHAR(100),
    is_verified_filing BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- High-performance relational indexes
CREATE INDEX IF NOT EXISTS idx_splc_source_type ON corporate_counterparties_splc(source_symbol, counterparty_type);
CREATE INDEX IF NOT EXISTS idx_splc_target_company ON corporate_counterparties_splc(target_company_name);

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


-- 6. Institutional Valuation DAG Evaluations Relational Table
-- Persists normalized valuation models, WACC, DCF, and edge-case resolutions
CREATE TABLE IF NOT EXISTS financial_dag_evaluations (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(30) NOT NULL REFERENCES companies(symbol) ON DELETE CASCADE,
    ticker VARCHAR(30) NOT NULL,
    fiscal_year VARCHAR(10) NOT NULL,
    valuation_model VARCHAR(60) NOT NULL,
    sector_regime VARCHAR(50) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    unit_scale VARCHAR(20) DEFAULT 'CRORES',
    market_cap NUMERIC(18, 4) CHECK (market_cap >= 0),
    enterprise_value NUMERIC(18, 4),
    cost_of_equity NUMERIC(10, 6) CHECK (cost_of_equity >= 0 AND cost_of_equity <= 1.0),
    cost_of_debt_after_tax NUMERIC(10, 6) CHECK (cost_of_debt_after_tax >= 0 AND cost_of_debt_after_tax <= 1.0),
    wacc NUMERIC(10, 6) CHECK (wacc > 0 AND wacc <= 1.0),
    terminal_growth_rate NUMERIC(10, 6) CHECK (terminal_growth_rate >= -0.10 AND terminal_growth_rate <= 0.20),
    intrinsic_value_per_share NUMERIC(14, 4),
    live_price NUMERIC(14, 4) CHECK (live_price >= 0),
    implied_upside_pct NUMERIC(10, 4),
    dag_status VARCHAR(30) NOT NULL,
    missing_dependency VARCHAR(100),
    lineage_metadata JSONB DEFAULT '{}'::jsonb,
    edge_cases_applied JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dag_evaluations_sym ON financial_dag_evaluations(symbol, fiscal_year, created_at DESC);
