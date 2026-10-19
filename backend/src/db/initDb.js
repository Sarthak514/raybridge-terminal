import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTimescalePool, query, checkTimescaleStatus } from './timescalePool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function initTimescaleSchema() {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  console.log('='.repeat(65));
  console.log('  TIMESCALEDB / POSTGRESQL INITIALIZATION (Driver: pg)');
  console.log('='.repeat(65));

  const pool = getTimescalePool();
  try {
    console.log('  * Connecting to PostgreSQL / TimescaleDB instance...');
    const client = await pool.connect();
    try {
      console.log('  * Executing schema.sql DDL definitions...');
      await client.query(sql);
      console.log('  * Tables created: companies, financial_statements (Hypertable),');
      console.log('    corporate_counterparties_splc, market_ticks_history.');
      console.log('  * Hypertables & indexes configured successfully.');
    } finally {
      client.release();
    }

    const status = await checkTimescaleStatus();
    console.log('  * Engine Status: ', status.engine || status.status);
    console.log('  * Companies:     ', status.stocksCount);
    console.log('  * Statements:    ', status.statementsCount);
    console.log('='.repeat(65));
    return { success: true, status };
  } catch (err) {
    console.warn('  ! TimescaleDB Init Warning:', err.message);
    console.log('  * Note: Ensure local PostgreSQL/TimescaleDB is running on port 5432.');
    console.log('  * The Cache-Aside Layer will gracefully manage transient caching in-memory.');
    console.log('='.repeat(65));
    return { success: false, error: err.message };
  }
}

// Allow direct CLI execution: node backend/src/db/initDb.js
if (process.argv[1] && process.argv[1].endsWith('initDb.js')) {
  initTimescaleSchema()
    .then((res) => {
      if (res.success) process.exit(0);
      else process.exit(0); // non-zero avoided so dev workflow continues gracefully
    })
    .catch((err) => {
      console.error('Fatal init error:', err);
      process.exit(1);
    });
}
