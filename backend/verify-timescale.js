const { Pool } = require('pg');
// Update these credentials to match your local database settings if different
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'postgres',
  password: 'your_password_here', // Put your actual database password here
  port: 5432,
});

async function verifyDatabase() {
  console.log("======= STARTING TIMESCALEDB VERIFICATION =======");
  try {
    // 1. Check Extension Active Status
    const extCheck = await pool.query(
      "SELECT extname, extversion FROM pg_extension WHERE extname = 'timescaledb';"
    );
    
    if (extCheck.rows.length === 0) {
      console.error("❌ ERROR: The TimescaleDB extension is NOT installed or enabled on this database.");
      console.log("👉 Antigravity may be running standard PostgreSQL without time-series optimizations.");
      await pool.end();
      return;
    }
    
    console.log(`✅ SUCCESS: TimescaleDB Extension is ACTIVE (Version: ${extCheck.rows[0].extversion})`);

    // 2. Check if table is a true hypertable
    const hyperCheck = await pool.query(`
      SELECT hypertable_schema, hypertable_name, time_column 
      FROM timescaledb_information.hypertables 
      WHERE hypertable_name = 'financial_statements';
    `);

    if (hyperCheck.rows.length === 0) {
      console.warn("⚠️  WARNING: The 'financial_statements' table exists but it is a STANDARD table, NOT a TimescaleDB hypertable.");
      console.log("👉 The migration script skipped or failed during the 'create_hypertable' step.");
    } else {
      console.log(`🚀 CONFIRMED: 'financial_statements' is a true HYPERTABLE chunked by '${hyperCheck.rows[0].time_column}'!`);
    }

  } catch (err) {
    console.error("❌ CONNECTION ERROR: Could not connect to the local PostgreSQL database server.", err.message);
  } finally {
    await pool.end();
    console.log("=================================================");
  }
}

verifyDatabase();
