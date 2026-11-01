/**
 * XBRL Bridge Service
 * Integrates the standalone xbrl-terminal-engine with RayBridge Terminal.
 * Triggers on-demand autonomous 10-year XBRL & concall ingestion pipelines,
 * monitors ingestion health, and inspects shared Neon DB statutory tables.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import pg from "pg";

const XBRL_ENGINE_DIR = "C:\\Users\\tyagi\\Desktop\\xbrl-terminal-engine";

const { Pool } = pg;
let neonPool = null;

function getNeonPool() {
  if (!neonPool) {
    const connStr = process.env.DATABASE_URL;
    if (!connStr) {
      throw new Error("DATABASE_URL is not set in environment");
    }
    neonPool = new Pool({
      connectionString: connStr,
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
    });
  }
  return neonPool;
}

/**
 * Trigger scraperPipeline.js for a given symbol.
 * Runs in a separate process in xbrl-terminal-engine directory.
 */
export async function triggerXBRLIngestion(symbol, options = {}) {
  const sym = String(symbol || "").trim().toUpperCase();
  if (!sym) {
    throw new Error("Symbol is required for XBRL ingestion");
  }

  const startTime = Date.now();

  return new Promise((resolve, reject) => {
    const args = ["scraperPipeline.js", sym];
    if (options.validateArchetypes) {
      args.push("--validate-archetypes");
    }

    const child = spawn("node", args, {
      cwd: XBRL_ENGINE_DIR,
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env },
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    // Timeout protection: 5 minutes max for full 10-year scrape + concall extraction
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`XBRL ingestion timed out after 300s for symbol ${sym}`));
    }, 300000);

    child.on("close", (code) => {
      clearTimeout(timer);
      const durationMs = Date.now() - startTime;
      if (code === 0) {
        resolve({
          success: true,
          symbol: sym,
          exitCode: code,
          durationMs,
          output: stdout.slice(-2000), // last 2KB for concise response
        });
      } else {
        // If it exited with error, capture tail of stderr/stdout
        const combinedErr = stderr || stdout.slice(-2000);
        reject(new Error(`scraperPipeline failed with code ${code}: ${combinedErr}`));
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

/**
 * Trigger batch ingestion file-drop worker in xbrl-terminal-engine
 */
export async function triggerBatchIngestion() {
  const startTime = Date.now();
  return new Promise((resolve, reject) => {
    const child = spawn("node", ["batchIngestionWorker.js"], {
      cwd: XBRL_ENGINE_DIR,
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env },
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (c) => { stdout += c.toString(); });
    child.stderr.on("data", (c) => { stderr += c.toString(); });

    child.on("close", (code) => {
      const durationMs = Date.now() - startTime;
      if (code === 0) {
        resolve({ success: true, exitCode: code, durationMs, output: stdout });
      } else {
        reject(new Error(`batchIngestionWorker exited with code ${code}: ${stderr || stdout}`));
      }
    });
  });
}

/**
 * Check the status of filings in Neon DB for a specific symbol
 */
export async function getSymbolFilingsStatus(symbol) {
  const sym = String(symbol || "").trim().toUpperCase();
  const pool = getNeonPool();

  try {
    const filingsRes = await pool.query(
      `SELECT fiscal_year, fiscal_quarter, report_nature, period_date, total_revenue, net_income, created_at
       FROM corporate_statutory_filings
       WHERE symbol = $1
       ORDER BY fiscal_year DESC, period_date DESC
       LIMIT 50;`,
      [sym]
    );

    const concallRes = await pool.query(
      `SELECT filing_date, fiscal_period, forward_guidance, sentiment_score
       FROM corporate_concall_intelligence
       WHERE symbol = $1
       ORDER BY filing_date DESC
       LIMIT 10;`,
      [sym]
    ).catch(() => ({ rows: [] }));

    const splcRes = await pool.query(
      `SELECT counterparty_type, COUNT(*) as count
       FROM corporate_counterparties_splc
       WHERE symbol = $1
       GROUP BY counterparty_type;`,
      [sym]
    ).catch(() => ({ rows: [] }));

    return {
      symbol: sym,
      hasFilings: filingsRes.rows.length > 0,
      totalFilingsCount: filingsRes.rows.length,
      filings: filingsRes.rows,
      concallsCount: concallRes.rows.length,
      concalls: concallRes.rows,
      splcSummary: splcRes.rows,
    };
  } catch (err) {
    return {
      symbol: sym,
      hasFilings: false,
      error: err.message,
    };
  }
}
