import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "../config/index.js";
import {
  getEmbeddedEngine,
  initEmbeddedSchema,
  embeddedUpsertStock,
  embeddedInsertStatementsBatch,
  embeddedInsertSplcBatch,
  embeddedInsertTick,
  embeddedGetHistoricalStatements,
  embeddedGetSplcCounterparties,
  embeddedGetTimeBucketRollups,
  getEmbeddedEngineStats
} from "./embeddedEngine.js";

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let pool = null;
let isTimescaleConnected = false;
let hasTimescaleExtension = false;

/**
 * Get TimescaleDB Pool (PostgreSQL) if configured
 */
export function getTimescalePool() {
  if (pool) return pool;

  const connectionString = config.databaseUrl;
  if (!connectionString) {
    return null;
  }

  try {
    pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 4000,
      ssl: connectionString.includes("sslmode=require") ? { rejectUnauthorized: false } : false
    });

    pool.on("error", (err) => {
      console.warn("[TimescaleDB Pool Error]", err.message);
      isTimescaleConnected = false;
    });

    return pool;
  } catch (err) {
    console.warn("[TimescaleDB] Could not initialize connection pool:", err.message);
    return null;
  }
}

/**
 * Health Check for TimescaleDB Engine (Supports both Remote TimescaleDB and Local Embedded Engine)
 */
export async function checkTimescaleHealth() {
  const p = getTimescalePool();
  if (p) {
    try {
      const client = await p.connect();
      try {
        const extCheck = await client.query("SELECT extversion FROM pg_extension WHERE extname = 'timescaledb';");
        hasTimescaleExtension = extCheck.rows.length > 0;
        const version = hasTimescaleExtension ? extCheck.rows[0].extversion : null;

        let hypertableCount = 0;
        if (hasTimescaleExtension) {
          const htRes = await client.query("SELECT COUNT(*) AS c FROM timescaledb_information.hypertables;");
          hypertableCount = parseInt(htRes.rows[0].c, 10);
        }

        isTimescaleConnected = true;
        return {
          status: "connected",
          mode: "Remote PostgreSQL / TimescaleDB Cloud",
          connected: true,
          timescaleExtension: hasTimescaleExtension,
          version: version ? `TimescaleDB ${version}` : "PostgreSQL (Standard)",
          hypertables: hypertableCount,
          timeBucketSupported: true,
          storage: "cloud/remote"
        };
      } finally {
        client.release();
      }
    } catch (err) {
      isTimescaleConnected = false;
      console.warn("[TimescaleDB] Remote connection failed, falling back to embedded engine:", err.message);
    }
  }

  // Fallback to embedded persistent engine
  return getEmbeddedEngineStats();
}

/**
 * Initialize Schema, Tables, Hypertables, and Compression
 */
export async function initTimescaleSchema() {
  const p = getTimescalePool();
  if (p) {
    try {
      const client = await p.connect();
      try {
        const schemaPath = path.resolve(__dirname, "schema.sql");
        const sql = fs.readFileSync(schemaPath, "utf8");
        await client.query(sql);
        isTimescaleConnected = true;
        return {
          success: true,
          mode: "Remote PostgreSQL / TimescaleDB",
          message: "Successfully applied TimescaleDB schema, hypertables, and compression policies."
        };
      } finally {
        client.release();
      }
    } catch (err) {
      console.warn("[TimescaleDB] Remote schema init failed, falling back to embedded schema:", err.message);
    }
  }

  // Initialize embedded persistent engine
  return initEmbeddedSchema();
}

/**
 * Upsert a stock into relational metadata
 */
export async function upsertStock(stock) {
  const p = getTimescalePool();
  if (p && isTimescaleConnected) {
    try {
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
    } catch (err) {
      console.warn("[TimescaleDB] Remote upsertStock error, routing to embedded:", err.message);
    }
  }

  return embeddedUpsertStock(stock);
}

/**
 * Insert or update 10-year historical statements into financial_statements hypertable
 */
export async function insertFinancialStatementsBatch(rows) {
  if (!rows || rows.length === 0) return 0;
  const p = getTimescalePool();
  if (p && isTimescaleConnected) {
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
          r.period_date, r.symbol, r.statement_type || "ANNUAL", r.fiscal_year,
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
      console.warn("[TimescaleDB] Remote batch statements failed, falling back to embedded:", err.message);
    } finally {
      client.release();
    }
  }

  return embeddedInsertStatementsBatch(rows);
}

/**
 * Ingest SPLC Corporate Counterparties into relational table
 */
export async function insertSplcCounterpartiesBatch(symbol, counterparties) {
  if (!counterparties || counterparties.length === 0) return 0;
  const p = getTimescalePool();
  if (p && isTimescaleConnected) {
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
          c.type,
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
      console.warn("[TimescaleDB] Remote SPLC batch failed, falling back to embedded:", err.message);
    } finally {
      client.release();
    }
  }

  return embeddedInsertSplcBatch(symbol, counterparties);
}

/**
 * Commit market tick into hypertable
 */
export async function insertMarketTick(symbol, tickData) {
  const p = getTimescalePool();
  if (p && isTimescaleConnected) {
    try {
      const q = `
        INSERT INTO market_ticks_history (time, symbol, price, high_price, low_price, open_price, volume, change_val, pct_change, source)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);
      `;
      const vals = [
        tickData.time || new Date().toISOString(),
        symbol.toUpperCase(),
        tickData.price || 0,
        tickData.high || tickData.price || 0,
        tickData.low || tickData.price || 0,
        tickData.open || tickData.price || 0,
        tickData.volume || 0,
        tickData.change || 0,
        tickData.pctChange || 0,
        tickData.source || "LIVE_GATEWAY"
      ];
      await p.query(q, vals);
      return;
    } catch (err) {
      console.warn("[TimescaleDB] Remote tick insert failed:", err.message);
    }
  }

  return embeddedInsertTick(symbol, tickData);
}

/**
 * Retrieve 10-Year Historical Financial Statements from TimescaleDB
 */
export async function getHistoricalStatementsFromDb(symbol) {
  const p = getTimescalePool();
  if (p && isTimescaleConnected) {
    try {
      const q = `
        SELECT * FROM financial_statements
        WHERE symbol = $1
        ORDER BY period_date ASC;
      `;
      const res = await p.query(q, [symbol.toUpperCase()]);
      if (res.rows.length > 0) return res.rows;
    } catch (err) {
      console.warn(`[TimescaleDB] Failed to query historical statements for ${symbol}:`, err.message);
    }
  }

  return embeddedGetHistoricalStatements(symbol);
}

/**
 * Retrieve SPLC Counterparties from Database
 */
export async function getSplcCounterpartiesFromDb(symbol) {
  const p = getTimescalePool();
  if (p && isTimescaleConnected) {
    try {
      const q = `
        SELECT * FROM corporate_counterparties_splc
        WHERE symbol = $1
        ORDER BY counterparty_type, rank_num ASC;
      `;
      const res = await p.query(q, [symbol.toUpperCase()]);
      if (res.rows.length > 0) {
        const suppliers = res.rows.filter(r => r.counterparty_type === "SUPPLIER");
        const customers = res.rows.filter(r => r.counterparty_type === "CUSTOMER");
        return { suppliers, customers };
      }
    } catch (err) {
      console.warn(`[TimescaleDB] Failed to query SPLC counterparties for ${symbol}:`, err.message);
    }
  }

  return embeddedGetSplcCounterparties(symbol);
}

/**
 * Native TimescaleDB time_bucket() Rollup Query
 */
export async function getTimeBucketRollups(symbol, bucketInterval = "1 month") {
  const p = getTimescalePool();
  if (p && isTimescaleConnected) {
    try {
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
      if (res.rows && res.rows.length > 0) return res.rows;
    } catch (err) {
      console.warn(`[TimescaleDB] time_bucket query error for ${symbol}:`, err.message);
    }
  }

  return embeddedGetTimeBucketRollups(symbol, bucketInterval);
}
