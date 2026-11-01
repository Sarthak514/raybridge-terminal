import { config } from '../backend/src/config/index.js';
import { Pool } from '@neondatabase/serverless';

async function test() {
  const dbUrl = process.env.DATABASE_URL || config.databaseUrl;
  console.log('Connecting to Neon with serverless driver...');
  const pool = new Pool({ connectionString: dbUrl });
  const res = await pool.query('SELECT 1 as connected, current_database() as db, count(1) as companies_count FROM companies;');
  console.log('Connection Successful!');
  console.log('Result:', res.rows[0]);
  await pool.end();
}

test().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
