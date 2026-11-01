const fs = require('fs');
const { Pool } = require('C:/Users/tyagi/Desktop/xbrl-terminal-engine/node_modules/pg');

const envFile = fs.readFileSync('C:/Users/tyagi/Desktop/xbrl-terminal-engine/.env', 'utf8');
const match = envFile.match(/DATABASE_URL=(.*)/);
const connStr = match ? match[1].trim() : '';

const pool = new Pool({
  connectionString: connStr,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS on_demand_ingestion_queue (
        id SERIAL PRIMARY KEY,
        symbol VARCHAR(30) UNIQUE NOT NULL,
        status VARCHAR(30) DEFAULT 'PENDING',
        error_message TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        completed_at TIMESTAMPTZ
      );
    `);
    console.log('SUCCESS: on_demand_ingestion_queue table verified in Neon DB');
  } catch (err) {
    console.error('Error creating queue table:', err);
  } finally {
    await pool.end();
  }
}

run();
