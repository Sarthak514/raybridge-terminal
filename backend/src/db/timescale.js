import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "../config/index.js";

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let pool = null;
let isTimescaleConnected = false;
let hasTimescaleExtension = false;

export function getTimescalePool() {
  if (pool) return pool;

  const connectionString = config.databaseUrl || 
    `postgresql://${encodeURIComponent(config.timescale.user)}:${encodeURIComponent(config.timescale.password)}@${config.timescale.host}:${config.timescale.port}/${config.timescale.database}`;

  // Only create pool if databaseUrl is explicitly configured or host is not blank
  const isExplicitlyConfigured = Boolean(config.databaseUrl || process.env.TIMESCALE_HOST);

  if (!isExplicitlyConfigured && !process.env.DATABASE_URL) {
    return null;
  }

  try {
    pool = new Pool({
      connectionString,
      ssl: config.timescale.ssl,
      max: config.timescale.maxConnections,
      idleTimeoutMillis: config.timescale.idleTimeoutMillis,
      connectionTimeoutMillis: config.timescale.connectionTimeoutMillis,
    });

    pool.on("error", (err) => {
      console.warn("[TimescaleDB] Unexpected pool error:", err.message);
      isTimescaleConnected = false;
    });

    return pool;
  } catch (err) {
    console.warn("[TimescaleDB] Failed to initialize connection pool:", err.message);
    return null;
  }
}

/**
 * Health check & diagnostic inspector for TimescaleDB
 */
export async function checkTimescaleHealth() {
  const p = getTimescalePool();
  if (!p) {
    return {
      status: "unconfigured",
      connected: false,
      message: "DATABASE_URL not set in environment. Running in zero-dependency in-memory mode.",
      hypertables: 0,
      version: null,
    };
  }

  try {
    const client = await p.connect();
    try {
      const resTime = await client.query("SELECT NOW() as current_time, version() as pg_version;");
      
      let extVersion = null;
      try {
        const resExt = await client.query("SELECT extversion FROM pg_extension WHERE extname = 'timescaledb';");
        if (resExt.rows.length > 0) {
          extVersion = resExt.rows[0].extversion;
          hasTimescaleExtension = true;
        }
      } catch (e) {
        // timescaledb extension query failed
      }

      let hypertableCount = 0;
      if (hasTimescaleExtension) {
        try {
          const resHyper = await client.query("SELECT count(*)::int as count FROM timescaledb_information.hypertables;");
          hypertableCount = resHyper.rows[0]?.count || 0;
        } catch (e) {}
      }

      let stocksCount = 0;
      try {
        const resStocks = await client.query("SELECT count(*)::int as count FROM stocks;");
        stocksCount = resStocks.rows[0]?.count || 0;
      } catch (e) {}

      isTimescaleConnected = true;
      return {
        status: "connected",
        connected: true,
        timescaleExtension: Boolean(extVersion),
        timescaleVersion: extVersion,
        postgresVersion: resTime.rows[0]?.pg_version?.split(" ")[1] || "16+",
        hypertables: hypertableCount,
        registeredStocksCount: stocksCount,
        timestamp: resTime.rows[0]?.current_time,
      };
    } finally {
      client.release();
    }
  } catch (err) {
    isTimescaleConnected = false;
    return {
      status: "error",
      connected: false,
      message: err.message,
      hypertables: 0,
    };
  }
}

/**
 * Initializes the TimescaleDB production schema DDL
 */
export async function initTimescaleSchema() {
  const p = getTimescalePool();
  if (!p) {
    throw new Error("Cannot initialize schema: TimescaleDB pool not configured. Please set DATABASE_URL.");
  }

  const schemaSqlPath = path.join(__dirname, "schema.sql");
  const ddl = fs.readFileSync(schemaSqlPath, "utf-8");

  const client = await p.connect();
  try {
    await client.query(ddl);
    return { success: true, message: "TimescaleDB schema and hypertables successfully initialized." };
  } finally {
    client.release();
  }
}

/**
 * Upsert a stock into relational metadata
 */
export async function upsertStock(stock) {
  const p = getTimescalePool();
  if (!p) return null;

  const q = `
    INSERT INTO stocks (symbol, name, isin, exchange, sector_code, sector_name, industry, group_name, listing_year, is_distressed, prev_close, mcap_cr, metadata, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
    ON CONFLICT (symbol) DO UPDATE SET
      name = EXCLUDED.name,
      sector_code = EXCLUDED.sector_code,
      sector_name = EXCLUDED.sector_name,
      industry = EXCLUDED.industry,
      group_name = EXCLUDED.group_name,
      listing_year = EXCLUDED.listing_year,
      is_distressed = EXCLUDED.is_distressed,
      prev_close = EXCLUDED.prev_close,
      mcap_cr = EXCLUDED.mcap_cr,
      metadata = EXCLUDED.metadata,
      updated_at = NOW()
    RETURNING *;
  `;

  const vals = [
    stock.symbol,
    stock.name || stock.symbol,
    stock.isin || null,
    stock.exchange || "NSE",
    stock.sectorCode || "281",
    stock.sectorName || "Capital Goods & Manufacturing",
    stock.industry || stock.sectorName || "",
    stock.group || "Indian Private Sector",
    stock.listingYear || 2010,
    Boolean(stock.isDistressed),
    stock.prevClose || 0,
    stock.mcap || 0,
    JSON.stringify(stock.metadata || {}),
  ];

  const res = await p.query(q, vals);
  return res.rows[0];
}

/**
 * Insert or update 10-year historical statements into financial_statements hypertable
 */
export async function insertFinancialStatementsBatch(rows) {
  const p = getTimescalePool();
  if (!p || rows.length === 0) return 0;

  const client = await p.connect();
  try {
    await client.query("BEGIN;");
    for (const r of rows) {
      const q = `
        INSERT INTO financial_statements (
          period_date, symbol, statement_type, fiscal_year, revenue_cr, ebitda_cr, pat_cr, pbt_cr,
          net_worth_cr, total_debt_cr, cash_flow_ops_cr, capex_cr, opm_pct, npm_pct, roe_pct, roce_pct,
          pe_ratio, pb_ratio, de_ratio, line_items
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20
        ) ON CONFLICT (period_date, symbol, statement_type) DO UPDATE SET
          fiscal_year = EXCLUDED.fiscal_year,
          revenue_cr = EXCLUDED.revenue_cr,
          ebitda_cr = EXCLUDED.ebitda_cr,
          pat_cr = EXCLUDED.pat_cr,
          pbt_cr = EXCLUDED.pbt_cr,
          net_worth_cr = EXCLUDED.net_worth_cr,
          total_debt_cr = EXCLUDED.total_debt_cr,
          cash_flow_ops_cr = EXCLUDED.cash_flow_ops_cr,
          capex_cr = EXCLUDED.capex_cr,
          opm_pct = EXCLUDED.opm_pct,
          npm_pct = EXCLUDED.npm_pct,
          roe_pct = EXCLUDED.roe_pct,
          roce_pct = EXCLUDED.roce_pct,
          pe_ratio = EXCLUDED.pe_ratio,
          pb_ratio = EXCLUDED.pb_ratio,
          de_ratio = EXCLUDED.de_ratio,
          line_items = EXCLUDED.line_items;
      `;
      const vals = [
        r.period_date, r.symbol, r.statement_type, r.fiscal_year,
        r.revenue_cr || 0, r.ebitda_cr || 0, r.pat_cr || 0, r.pbt_cr || 0,
        r.net_worth_cr || 0, r.total_debt_cr || 0, r.cash_flow_ops_cr || 0, r.capex_cr || 0,
        r.opm_pct || 0, r.npm_pct || 0, r.roe_pct || 0, r.roce_pct || 0,
        r.pe_ratio || 0, r.pb_ratio || 0, r.de_ratio || 0,
        JSON.stringify(r.line_items || {})
      ];
      await client.query(q, vals);
    }
    await client.query("COMMIT;");
    return rows.length;
  } catch (err) {
    await client.query("ROLLBACK;");
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Ingest SPLC Corporate Counterparties into relational table
 */
export async function insertSplcCounterpartiesBatch(symbol, counterparties) {
  const p = getTimescalePool();
  if (!p || !counterparties || counterparties.length === 0) return 0;

  const client = await p.connect();
  try {
    await client.query("BEGIN;");
    await client.query("DELETE FROM corporate_counterparties_splc WHERE symbol = $1;", [symbol]);

    for (const c of counterparties) {
      const q = `
        INSERT INTO corporate_counterparties_splc (
          symbol, counterparty_type, rank_num, counterparty_name, role_description, share_pct,
          contract_terms, counterparty_ticker, filing_citation, origin_region, is_verified_filing
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);
      `;
      const vals = [
        symbol,
        c.type, // 'SUPPLIER' or 'CUSTOMER'
        c.rank || 1,
        c.name,
        c.role || "",
        c.share || 0,
        c.terms || "",
        c.ticker || null,
        c.citation || "Audited Ind-AS Filings",
        c.origin || "India",
        c.isVerified !== false
      ];
      await client.query(q, vals);
    }
    await client.query("COMMIT;");
    return counterparties.length;
  } catch (err) {
    await client.query("ROLLBACK;");
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Retrieve 10-Year Historical Financial Statements from TimescaleDB
 */
export async function getHistoricalStatementsFromDb(symbol) {
  const p = getTimescalePool();
  if (!p) return null;

  try {
    const q = `
      SELECT * FROM financial_statements
      WHERE symbol = $1
      ORDER BY period_date ASC;
    `;
    const res = await p.query(q, [symbol.toUpperCase()]);
    if (res.rows.length === 0) return null;
    return res.rows;
  } catch (err) {
    console.warn(`[TimescaleDB] Failed to query historical statements for ${symbol}:`, err.message);
    return null;
  }
}

/**
 * Retrieve SPLC Counterparties from Database
 */
export async function getSplcCounterpartiesFromDb(symbol) {
  const p = getTimescalePool();
  if (!p) return null;

  try {
    const q = `
      SELECT * FROM corporate_counterparties_splc
      WHERE symbol = $1
      ORDER BY counterparty_type, rank_num ASC;
    `;
    const res = await p.query(q, [symbol.toUpperCase()]);
    if (res.rows.length === 0) return null;

    const suppliers = res.rows.filter(r => r.counterparty_type === "SUPPLIER");
    const customers = res.rows.filter(r => r.counterparty_type === "CUSTOMER");
    return { suppliers, customers };
  } catch (err) {
    console.warn(`[TimescaleDB] Failed to query SPLC counterparties for ${symbol}:`, err.message);
    return null;
  }
}

/**
 * Native TimescaleDB time_bucket() Rollup Query
 * Effortlessly groups data over time buckets (e.g. 1 month, 3 months, 1 year)
 */
export async function getTimeBucketRollups(symbol, bucketInterval = "1 month") {
  const p = getTimescalePool();
  if (!p) return null;

  try {
    // If Timescale extension is available, use native time_bucket(); otherwise fallback to date_trunc
    const sql = hasTimescaleExtension
      ? `
        SELECT
          time_bucket($1::interval, time) AS bucket_time,
          first(price, time) AS bucket_open,
          max(high_price) AS bucket_high,
          min(low_price) AS bucket_low,
          last(price, time) AS bucket_close,
          sum(volume) AS total_volume,
          avg(price) AS vwap_price
        FROM market_ticks_history
        WHERE symbol = $2
        GROUP BY bucket_time
        ORDER BY bucket_time ASC;
      `
      : `
        SELECT
          date_trunc('month', time) AS bucket_time,
          avg(price) AS vwap_price,
          max(high_price) AS bucket_high,
          min(low_price) AS bucket_low,
          sum(volume) AS total_volume
        FROM market_ticks_history
        WHERE symbol = $2
        GROUP BY bucket_time
        ORDER BY bucket_time ASC;
      `;

    const res = await p.query(sql, hasTimescaleExtension ? [bucketInterval, symbol.toUpperCase()] : [symbol.toUpperCase()]);
    return res.rows;
  } catch (err) {
    console.warn(`[TimescaleDB] time_bucket query error for ${symbol}:`, err.message);
    return null;
  }
}
