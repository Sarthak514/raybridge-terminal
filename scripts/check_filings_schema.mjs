import pg from 'pg';
process.loadEnvFile('.env');

const pool = new pg.Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  const sample = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'corporate_statutory_filings';
  `);
  console.log("Columns of corporate_statutory_filings:");
  console.table(sample.rows);

  const row = await pool.query(`
    SELECT symbol, fiscal_year, total_revenue, net_income, line_items, metadata
    FROM corporate_statutory_filings
    WHERE symbol = 'RELIANCE'
    ORDER BY fiscal_year DESC
    LIMIT 1;
  `);
  console.log("Sample Reliance row line_items keys:", Object.keys(row.rows[0].line_items || {}));
  console.log("Sample Reliance row metadata keys:", Object.keys(row.rows[0].metadata || {}));

  await pool.end();
}

run().catch(console.error);
