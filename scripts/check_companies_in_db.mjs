import pg from 'pg';
process.loadEnvFile('.env');

const pool = new pg.Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  const sampleCross = await pool.query(`
    SELECT symbol, company_name, live_cmp, dynamic_mcap_cr, latest_fiscal_year, revenue_cr, pat_cr, dynamic_pe_ratio, dynamic_ev_ebitda
    FROM v_company_valuation_cross
    WHERE symbol IN ('RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'WCIL', 'MARUTI', 'ITC', 'POLYCAB', 'SUNPHARMA', 'LT')
    ORDER BY dynamic_mcap_cr DESC NULLS LAST;
  `);
  console.log("Sample cross-cutting valuation records for 10 companies:");
  console.table(sampleCross.rows);

  await pool.end();
}

run().catch(console.error);
