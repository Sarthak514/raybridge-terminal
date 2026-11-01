const fs = require('fs');
const { Pool } = require('C:/Users/tyagi/Desktop/xbrl-terminal-engine/node_modules/pg');

const envFile = fs.readFileSync('C:/Users/tyagi/Desktop/xbrl-terminal-engine/.env', 'utf8');
const match = envFile.match(/DATABASE_URL=(.*)/);
const connStr = match ? match[1].trim() : '';

const pool = new Pool({
  connectionString: connStr,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  const fsRows = await pool.query(`
    SELECT symbol, count(*) as count, min(fiscal_year) as min_fy, max(fiscal_year) as max_fy
    FROM financial_statements
    GROUP BY symbol
    ORDER BY count DESC
  `);
  console.log(`\n=== FINANCIAL STATEMENTS IN NEON DB (${fsRows.rows.length} COMPANIES) ===`);
  console.table(fsRows.rows);

  const filingRows = await pool.query(`
    SELECT symbol, count(*) as count, min(fiscal_year) as min_fy, max(fiscal_year) as max_fy
    FROM corporate_statutory_filings
    GROUP BY symbol
    ORDER BY count DESC
  `);
  console.log(`\n=== CORPORATE STATUTORY FILINGS IN NEON DB (${filingRows.rows.length} COMPANIES) ===`);
  console.table(filingRows.rows);

  await pool.end();
}

main().catch(console.error);
