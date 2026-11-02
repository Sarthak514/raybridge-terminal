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
  const res = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'market_quotes_latest'");
  console.log('Columns in market_quotes_latest:', res.rows.map(r => r.column_name));
  await pool.end();
}

run();
