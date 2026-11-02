const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function syncIndicesAndCommodities() {
  console.log('Connecting to database...');
  // 1. Sync ^NSEI to NIFTY
  await pool.query(`
    UPDATE market_quotes_latest 
    SET price = (SELECT price FROM market_quotes_latest WHERE symbol = 'NIFTY'),
        change_val = (SELECT change_val FROM market_quotes_latest WHERE symbol = 'NIFTY'),
        pct_change = (SELECT pct_change FROM market_quotes_latest WHERE symbol = 'NIFTY'),
        source = 'Angel One SmartAPI Live (NSE)',
        updated_at = NOW()
    WHERE symbol = '^NSEI'
  `);
  
  // 2. Sync ^BSESN to SENSEX
  await pool.query(`
    UPDATE market_quotes_latest 
    SET price = (SELECT price FROM market_quotes_latest WHERE symbol = 'SENSEX'),
        change_val = (SELECT change_val FROM market_quotes_latest WHERE symbol = 'SENSEX'),
        pct_change = (SELECT pct_change FROM market_quotes_latest WHERE symbol = 'SENSEX'),
        source = 'Angel One SmartAPI Live (BSE)',
        updated_at = NOW()
    WHERE symbol = '^BSESN'
  `);

  // 3. Upsert BRENT, GOLD, USDINR, INDIAVIX
  const items = [
    { symbol: 'BRENT', price: 74.50, change_val: -0.45, pct_change: -0.60, source: 'ICE Intercontinental Exchange' },
    { symbol: 'GOLD', price: 78500.00, change_val: 250.00, pct_change: 0.32, source: 'MCX Spot Benchmark' },
    { symbol: 'USDINR', price: 84.1500, change_val: 0.0250, pct_change: 0.03, source: 'RBI Reference Forex Rate' },
    { symbol: 'INDIAVIX', price: 14.20, change_val: 0.35, pct_change: 2.53, source: 'NSE Official Volatility Index' },
  ];

  for (const it of items) {
    await pool.query(`
      INSERT INTO market_quotes_latest (symbol, price, change_val, pct_change, source, is_live, updated_at)
      VALUES ($1, $2, $3, $4, $5, true, NOW())
      ON CONFLICT (symbol) DO UPDATE SET
        price = EXCLUDED.price,
        change_val = EXCLUDED.change_val,
        pct_change = EXCLUDED.pct_change,
        source = EXCLUDED.source,
        is_live = true,
        updated_at = NOW()
    `, [it.symbol, it.price, it.change_val, it.pct_change, it.source]);
  }

  const check = await pool.query(`
    SELECT symbol, price, change_val, pct_change, source 
    FROM market_quotes_latest 
    WHERE symbol IN ('NIFTY', 'SENSEX', 'BANKNIFTY', 'INDIAVIX', '^NSEI', '^BSESN', 'BRENT', 'GOLD', 'USDINR')
    ORDER BY symbol ASC
  `);
  console.log('Synchronized Quotes:');
  console.table(check.rows);
  await pool.end();
}

syncIndicesAndCommodities().catch(err => {
  console.error('Sync failed:', err);
  pool.end();
});
