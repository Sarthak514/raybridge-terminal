const fs = require('fs');
const path = require('path');
const { Pool } = require('C:/Users/tyagi/Desktop/xbrl-terminal-engine/node_modules/pg');

const envFile = fs.readFileSync('C:/Users/tyagi/Desktop/xbrl-terminal-engine/.env', 'utf8');
const match = envFile.match(/DATABASE_URL=(.*)/);
const connStr = match ? match[1].trim() : '';

const pool = new Pool({
  connectionString: connStr,
  ssl: { rejectUnauthorized: false }
});

async function audit() {
  console.log('====================================================');
  console.log('FORENSIC AUDIT OF RAYBRIDGE TERMINAL CODEBASE & DATA');
  console.log('====================================================\n');

  // 1. Audit Database
  console.log('--- 1. DATABASE AUDIT (Neon PostgreSQL) ---');
  const cCount = await pool.query('SELECT count(*) FROM companies');
  const fCount = await pool.query('SELECT count(*) FROM financial_statements');
  const sCount = await pool.query('SELECT count(*) FROM corporate_statutory_filings');
  const splcCount = await pool.query('SELECT count(*) FROM corporate_counterparties_splc');
  const qCount = await pool.query('SELECT count(*) FROM market_quotes_latest');
  const tCount = await pool.query('SELECT count(*) FROM market_ticks_history');

  console.log({
    companies: Number(cCount.rows[0].count),
    financial_statements: Number(fCount.rows[0].count),
    corporate_statutory_filings: Number(sCount.rows[0].count),
    corporate_counterparties_splc: Number(splcCount.rows[0].count),
    market_quotes_latest: Number(qCount.rows[0].count),
    market_ticks_history: Number(tCount.rows[0].count)
  });

  const distinctFS = await pool.query('SELECT count(DISTINCT symbol) as syms FROM financial_statements');
  const distinctFilings = await pool.query('SELECT count(DISTINCT symbol) as syms FROM corporate_statutory_filings');
  const distinctSPLC = await pool.query('SELECT count(DISTINCT source_symbol) as syms FROM corporate_counterparties_splc');
  const distinctTicks = await pool.query('SELECT count(DISTINCT symbol) as syms FROM market_ticks_history');

  console.log(`\nUnique symbols covered in database:`);
  console.log(`- financial_statements: ${distinctFS.rows[0].syms} companies with statements out of ${cCount.rows[0].count} equities`);
  console.log(`- corporate_statutory_filings: ${distinctFilings.rows[0].syms} companies with filings out of ${cCount.rows[0].count} equities`);
  console.log(`- corporate_counterparties_splc: ${distinctSPLC.rows[0].syms} companies with SPLC links`);
  console.log(`- market_ticks_history: ${distinctTicks.rows[0].syms} symbols with 1-Year candle history`);

  // 2. Audit Frontend Hardcoded Tables
  console.log('\n--- 2. FRONTEND HARDCODED / OVERRIDE AUDIT ---');
  
  // statutory-unit-engine.js
  const sue = fs.readFileSync('C:/Users/tyagi/Downloads/raybridge-terminal/frontend/js/core/statutory-unit-engine.js', 'utf8');
  const factsMatch = sue.match(/const LATEST_STATUTORY_STOCK_FACTS_DB\s*=\s*\{([\s\S]*?)\n\};/);
  if (factsMatch) {
    const keys = [...factsMatch[1].matchAll(/"([A-Z0-9_]+)":\s*\{/g)].map(m => m[1]);
    console.log(`[statutory-unit-engine.js] LATEST_STATUTORY_STOCK_FACTS_DB hardcoded companies (${keys.length}):`, keys);
  }

  // statutory-filings-tabs.js
  const sft = fs.readFileSync('C:/Users/tyagi/Downloads/raybridge-terminal/frontend/js/core/statutory-filings-tabs.js', 'utf8');
  const ovMatch = sft.match(/const STATUTORY_10Y_OVERRIDES\s*=\s*\{([\s\S]*?)\n\};/);
  if (ovMatch) {
    const keys = [...ovMatch[1].matchAll(/"([A-Z0-9_]+)":\s*\{/g)].map(m => m[1]);
    console.log(`[statutory-filings-tabs.js] STATUTORY_10Y_OVERRIDES hardcoded companies (${keys.length}):`, keys);
  }

  // SPLC
  const splcJs = fs.readFileSync('C:/Users/tyagi/Downloads/raybridge-terminal/frontend/js/modules/f09-f12-splc-supply-chain.js', 'utf8');
  const splcHardcoded = splcJs.match(/const\s+([A-Z0-9_]+_DATA|[A-Z0-9_]+_STATIC|[A-Z0-9_]+_REGISTRY)\s*=\s*[\{\[]/g);
  console.log(`[f09-f12-splc-supply-chain.js] Hardcoded registry objects found:`, splcHardcoded);

  // Macro
  const mps = fs.readFileSync('C:/Users/tyagi/Downloads/raybridge-terminal/frontend/js/core/market-pulse-search.js', 'utf8');
  const macroHardcoded = mps.match(/const macroRows\s*=\s*\[([\s\S]*?)\];/);
  if (macroHardcoded) {
    console.log(`[market-pulse-search.js] macroRows has hardcoded commodity prices (e.g. Brent $109.86, MCX Gold ₹1,48,950).`);
  }

  // 3. Audit Angel One Live Integration
  console.log('\n--- 3. ANGEL ONE LIVE INTEGRATION AUDIT ---');
  const angelSvc = fs.readFileSync('C:/Users/tyagi/Downloads/raybridge-terminal/backend/src/services/angelOneService.js', 'utf8');
  const angelLines = angelSvc.split('\n').length;
  console.log(`[backend/src/services/angelOneService.js] Exists (${angelLines} lines).`);
  
  // Check if frontend or functions actively calls Angel One API directly:
  const edgeRoute = fs.readFileSync('C:/Users/tyagi/Downloads/raybridge-terminal/functions/api/[[route]].js', 'utf8');
  const callsAngelDirectly = edgeRoute.includes('apiconnect.angelone.in');
  console.log(`[functions/api/[[route]].js] Calls Angel One API directly at runtime: ${callsAngelDirectly}`);

  // Check worker.js
  const workerJs = fs.readFileSync('C:/Users/tyagi/Downloads/raybridge-terminal/backend/worker.js', 'utf8');
  const workerCallsAngel = workerJs.includes('apiconnect.angelone.in');
  console.log(`[backend/worker.js] Calls Angel One API directly at runtime: ${workerCallsAngel}`);

  await pool.end();
}

audit().catch(console.error);
