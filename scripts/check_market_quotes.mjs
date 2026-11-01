import pg from 'pg';
process.loadEnvFile('.env');

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  const res = await pool.query(`SELECT symbol, price, prev_close, change_val, pct_change FROM market_quotes_latest`);
  console.log('Quotes in market_quotes_latest:', res.rows.length);
  console.table(res.rows.slice(0, 15));
  await pool.end();
}

run();
