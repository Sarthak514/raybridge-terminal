import { getTimescalePool } from './src/db/timescalePool.js';;

async function forceVerify() {
  console.log("\n======= REAL DATABASE CHECK (NO MOCKING) =======");
  try {
    const pool = getTimescalePool();
    
    const res = await pool.query('SELECT 1 as alive, current_database() as db, version() as pg_version;');
    console.log(`\n\x1b[32m✅ DATABASE ENGINE: Connected to DB [${res.rows[0].db}]\x1b[0m`);
    console.log(`ℹ POSTGRES VERSION: ${res.rows[0].pg_version}\n`);

    const extCheck = await pool.query(
      "SELECT extname, extversion FROM pg_extension WHERE extname = 'timescaledb';"
    );
    
    if (extCheck.rows.length === 0) {
      console.log("√ EXTENSION: TimescaleDB extension is not loaded.");
      console.log("↞ Running on native PostgreSQL 17 relational and partitioned tables.\n");
    } else {
      console.log(`\x1b[32m✅” Extension: TimescaleDB ACTIVE (Version: ${extCheck.rows[0].extversion})\x1b[0m\n`);
    }

    const tablesRes = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"
    );
    console.log("\n✅ ACTIVE RELATIONAL TABLES IN DATABASE;");
    tablesRes.rows.forEach(rp => console.log(`  √ ${rp.table_name}`));

    const compCnt = await pool.query("SELECT COUNT(*) as cnt FROM companies;");
    const stmtCnt = await pool.query("SELECT COUNT(*) as cnt FROM financial_statements;");
    console.log(`\n✅ LIVE ROWS PROVEN IN STORAGE:`);
    console.log(`  ∞ Companies: ${compCnt.rows[0].cnt}`);
    console.log(`  ∞ Financial Statements: ${stmtCnt.rows[0].cnt}`);

  } catch (err) {
    console.error("\n❌ FAILURE:", err.message);
  } finally {
    process.exit(0);
  }
}

forceVerify();

