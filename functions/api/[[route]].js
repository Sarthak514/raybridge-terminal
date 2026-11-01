import { neon } from '@neondatabase/serverless';

function getDb(env) {
  let connStr = (env?.DATABASE_URL || (typeof process !== 'undefined' ? process.env?.DATABASE_URL : '') || '').trim();
  // Strip surrounding quotes, whitespace, and CRLF
  connStr = connStr.replace(/^["']|["']$/g, '').trim();
  if (!connStr) {
    throw new Error('DATABASE_URL environment variable is not defined.');
  }

  const sql = neon(connStr, { fullResults: true });
  return {
    async query(text, params = []) {
      const res = await sql.query(text, params);
      const rows = Array.isArray(res) ? res : (res?.rows || []);
      return { rows };
    },
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

const BENCHMARK_INDICES = [
  { key: "NIFTY", symbol: "^NSEI", name: "NSE Nifty 50 TRI", price: 24180.80, change: -85.60, pctChange: -0.35, open: 24260.00, high: 24310.50, low: 24150.20, prevClose: 24266.40, isLive: false, source: "NSE Official Reference Index" },
  { key: "SENSEX", symbol: "^BSESN", name: "BSE Sensex 30", price: 79402.29, change: -280.15, pctChange: -0.35, open: 79650.00, high: 79810.00, low: 79350.00, prevClose: 79682.44, isLive: false, source: "BSE Official Reference Index" },
  { key: "BANKNIFTY", symbol: "^NSEBANK", name: "NSE Nifty Bank", price: 51550.00, change: -195.40, pctChange: -0.38, open: 51700.00, high: 51850.00, low: 51480.00, prevClose: 51745.40, isLive: false, source: "NSE Official Reference Index" },
  { key: "INDIAVIX", symbol: "INDIAVIX", name: "India VIX", price: 14.20, change: 0.35, pctChange: 2.53, open: 13.90, high: 14.50, low: 13.80, prevClose: 13.85, isLive: false, source: "NSE Official Volatility Index" },
  { key: "BRENT", symbol: "BRENT", name: "Brent Crude ($/bbl)", price: 74.50, change: -0.45, pctChange: -0.60, open: 74.90, high: 75.20, low: 74.10, prevClose: 74.95, isLive: false, source: "ICE Intercontinental Exchange" },
  { key: "GOLD", symbol: "GOLD", name: "Gold 24K (₹/10g)", price: 78500.00, change: 250.00, pctChange: 0.32, open: 78250.00, high: 78600.00, low: 78200.00, prevClose: 78250.00, isLive: false, source: "MCX Spot Benchmark" },
  { key: "USDINR", symbol: "USDINR", name: "USD / INR", price: 84.1500, change: 0.0250, pctChange: 0.03, open: 84.1200, high: 84.1800, low: 84.1100, prevClose: 84.1250, isLive: false, source: "RBI Reference Forex Rate" }
];

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/^\/api/, '');
  const method = request.method.toUpperCase();

  try {
    // 1. Health check
    if (pathname === '/health' || pathname === '') {
      let dbConnected = false;
      try {
        const pool = getDb(env);
        const check = await pool.query('SELECT 1 as alive;');
        dbConnected = Boolean(check.rows.length);
      } catch (_e) {}

      return json({
        status: 'ok',
        service: 'RayBridge Institutional Terminal Live Cloudflare Edge API',
        version: '19.0.0',
        platform: 'Cloudflare Pages Functions',
        databaseConnected: dbConnected,
        timestamp: new Date().toISOString(),
      });
    }

    // 2. Market Pulse & Indices
    if (pathname === '/market/pulse') {
      const now = new Date();
      const istTime = new Date(now.getTime() + 5.5 * 3600000);
      const day = istTime.getDay();
      const mins = istTime.getHours() * 60 + istTime.getMinutes();
      const isWeekday = day >= 1 && day <= 5;
      const isOpen = isWeekday && mins >= 555 && mins <= 930;

      let indices = [...BENCHMARK_INDICES];
      try {
        const pool = getDb(env);
        const res = await pool.query(
          `SELECT symbol, price, open_price, high_price, low_price, prev_close, change_val, pct_change, source, is_live
           FROM market_quotes_latest
           WHERE symbol IN ('NIFTY', 'SENSEX', 'BANKNIFTY', 'INDIAVIX', 'BRENT', 'GOLD', 'USDINR')`
        );
        if (res && res.rows && res.rows.length > 0) {
          const map = {};
          res.rows.forEach(r => { map[r.symbol.toUpperCase()] = r; });
          indices = indices.map(idx => {
            const row = map[idx.key];
            if (row && row.price != null) {
              return {
                ...idx,
                price: Number(row.price),
                change: Number(row.change_val || idx.change),
                pctChange: Number(row.pct_change || idx.pctChange),
                open: Number(row.open_price || idx.open),
                high: Number(row.high_price || idx.high),
                low: Number(row.low_price || idx.low),
                prevClose: Number(row.prev_close || idx.prevClose),
                source: row.source || idx.source,
                isLive: Boolean(row.is_live),
              };
            }
            return idx;
          });
        }
      } catch (_e) {}

      const mainIndices = indices.filter(i => ['NIFTY', 'SENSEX', 'BANKNIFTY', 'INDIAVIX'].includes(i.key));
      const macro = indices.filter(i => ['BRENT', 'GOLD', 'USDINR'].includes(i.key));

      return json({
        success: true,
        source: 'Cloudflare Edge Gateway (Neon DB + Exchange Benchmarks)',
        data: {
          timestamp: now.toISOString(),
          session: {
            isOpen,
            sessionStatus: isOpen ? 'NSE/BSE SESSION: LIVE' : 'NSE/BSE SESSION: MARKET CLOSED',
            istTime: istTime.toLocaleTimeString('en-GB', { hour12: false }) + ' IST',
            istDate: istTime.toISOString().split('T')[0],
            exchange: 'National Stock Exchange of India (NSE) / BSE Limited',
          },
          indices: mainIndices,
          macroCommodities: macro,
        },
      });
    }

    // 3. Market Session Status
    if (pathname === '/market/session') {
      const now = new Date();
      const istTime = new Date(now.getTime() + 5.5 * 3600000);
      const day = istTime.getDay();
      const mins = istTime.getHours() * 60 + istTime.getMinutes();
      const isWeekday = day >= 1 && day <= 5;
      const isOpen = isWeekday && mins >= 555 && mins <= 930;

      return json({
        success: true,
        data: {
          isOpen,
          sessionStatus: isOpen ? 'NSE/BSE SESSION: LIVE (09:15 - 15:30 IST)' : 'NSE/BSE SESSION: MARKET CLOSED',
          istTime: istTime.toLocaleTimeString('en-GB', { hour12: false }) + ' IST',
          istDate: istTime.toISOString().split('T')[0],
          exchange: 'National Stock Exchange of India (NSE) / BSE Limited',
        },
      });
    }

    // 4. Commodities
    if (pathname === '/market/commodities') {
      return json({
        success: true,
        source: 'MCX & ICE Global Feed Standby',
        timestamp: new Date().toISOString(),
        data: {
          brent: { key: 'brent', name: 'Brent Crude Oil', unit: '$/bbl', last: 74.50, chg: -0.45, pct: -0.60, isLive: false },
          wti: { key: 'wti', name: 'WTI Crude Oil', unit: '$/bbl', last: 70.80, chg: -0.30, pct: -0.42, isLive: false },
          gold: { key: 'gold', name: 'Gold 24K MCX', unit: '₹/10g', last: 78500, chg: 250, pct: 0.32, isLive: false },
          silver: { key: 'silver', name: 'Silver Futures', unit: '₹/kg', last: 94200, chg: 450, pct: 0.48, isLive: false },
          usdinr: { key: 'usdinr', name: 'USD / INR Spot', unit: '₹/$', last: 84.1500, chg: 0.0250, pct: 0.03, isLive: false },
          gsec: { key: 'gsec', name: '10Y Benchmark G-Sec Yield', unit: '%', last: 7.360, chg: 0.005, pct: 0.07, isLive: false },
        },
      });
    }

    // 5. Stocks Search: /api/stocks?query=XYZ
    if (pathname === '/stocks' && method === 'GET') {
      const q = url.searchParams.get('query') || url.searchParams.get('q') || '';
      const pool = getDb(env);
      let queryStr = `
        SELECT symbol, ticker, company_name as name, sector, industry, isin, exchange, group_name as "group", listing_year, prev_close, mcap_cr
        FROM companies
      `;
      const params = [];
      if (q.trim()) {
        queryStr += ` WHERE symbol ILIKE $1 OR ticker ILIKE $1 OR company_name ILIKE $1 `;
        params.push(`%${q.trim()}%`);
      }
      queryStr += ` ORDER BY mcap_cr DESC LIMIT 100;`;
      const res = await pool.query(queryStr, params);
      return json({ success: true, count: res.rows.length, query: q, stocks: res.rows });
    }

    // 6. Stock Chart: /api/stocks/:symbol/chart
    const chartMatch = pathname.match(/^\/stocks\/([^/]+)\/chart$/);
    if (chartMatch) {
      const sym = decodeURIComponent(chartMatch[1]).toUpperCase();
      const pool = getDb(env);
      const res = await pool.query(
        `SELECT time as date, open_price as open, high_price as high, low_price as low, close_price as close, volume
         FROM market_ticks_history
         WHERE symbol = $1
         ORDER BY time ASC LIMIT 100;`,
        [sym]
      );
      if (res.rows.length > 0) {
        return json({ success: true, symbol: sym, count: res.rows.length, candles: res.rows });
      }

      // Check latest quote in market_quotes_latest
      const qRes = await pool.query(
        `SELECT price, open_price, high_price, low_price, prev_close, volume, updated_at
         FROM market_quotes_latest WHERE symbol = $1 LIMIT 1;`,
        [sym]
      );
      if (qRes.rows.length > 0) {
        const q = qRes.rows[0];
        const px = Number(q.price || 0);
        const prev = Number(q.prev_close || px);
        const dStr = q.updated_at ? new Date(q.updated_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
        const candles = [
          { date: "2026-10-29", open: prev, high: Math.max(prev, px), low: Math.min(prev, px), close: prev, volume: Number(q.volume || 150000) },
          { date: dStr, open: Number(q.open_price || prev), high: Number(q.high_price || Math.max(prev, px)), low: Number(q.low_price || Math.min(prev, px)), close: px, volume: Number(q.volume || 250000) }
        ];
        return json({ success: true, symbol: sym, count: candles.length, candles });
      }

      return json({ success: true, symbol: sym, count: 0, candles: [] });
    }

    // 7. Stock Details: /api/stocks/:symbol
    const stockMatch = pathname.match(/^\/stocks\/([^/]+)$/);
    if (stockMatch) {
      const sym = decodeURIComponent(stockMatch[1]).toUpperCase();
      const pool = getDb(env);
      const cRes = await pool.query(`SELECT * FROM companies WHERE symbol = $1 LIMIT 1;`, [sym]);
      if (cRes.rows.length === 0) {
        return json({ success: false, error: `Company ${sym} not found.` }, 404);
      }
      const company = cRes.rows[0];
      const fsRes = await pool.query(
        `SELECT * FROM financial_statements WHERE symbol = $1 ORDER BY fiscal_date ASC;`,
        [sym]
      );
      return json({ success: true, symbol: sym, company, statements: fsRes.rows });
    }

    // 8. Terminal Stock Data: /api/terminal/stock
    if (pathname === '/terminal/stock') {
      const ticker = (url.searchParams.get('ticker') || url.searchParams.get('symbol') || 'RELIANCE').toUpperCase();
      const pool = getDb(env);
      const cRes = await pool.query(`SELECT * FROM companies WHERE symbol = $1 LIMIT 1;`, [ticker]);
      const fsRes = await pool.query(`SELECT * FROM financial_statements WHERE symbol = $1 ORDER BY fiscal_date ASC;`, [ticker]);
      return json({
        success: true,
        symbol: ticker,
        company: cRes.rows[0] || { symbol: ticker, name: ticker },
        statements: fsRes.rows || [],
        timestamp: new Date().toISOString(),
      });
    }

    // 9. SPLC Corporate Links: /api/terminal/corporate-links
    if (pathname === '/terminal/corporate-links') {
      const ticker = (url.searchParams.get('ticker') || 'RELIANCE').toUpperCase();
      const pool = getDb(env);
      const res = await pool.query(
        `SELECT COALESCE(counterparty_name, target_company_name) as name, role_description, share_pct as share, counterparty_ticker as ticker, origin_region as origin, counterparty_type
         FROM corporate_counterparties_splc
         WHERE source_symbol = $1 OR symbol = $1 OR ticker = $1
         ORDER BY rank_num ASC;`,
        [ticker]
      );
      const customers = res.rows.filter(r => String(r.counterparty_type || '').toUpperCase() === 'CUSTOMER');
      const suppliers = res.rows.filter(r => String(r.counterparty_type || '').toUpperCase() === 'STRATEGIC_SUPPLIER' || String(r.counterparty_type || '').toUpperCase() === 'SUPPLIER');
      return json({ success: true, ticker, customers, suppliers });
    }

    // 10. Concall Transcripts: /api/filings/:symbol/transcripts
    const concallMatch = pathname.match(/^\/filings\/([^/]+)\/transcripts$/);
    if (concallMatch) {
      const sym = decodeURIComponent(concallMatch[1]).toUpperCase();
      const pool = getDb(env);
      const res = await pool.query(
        `SELECT id, symbol, ticker, fiscal_year, period_type, period_date, metadata, created_at
         FROM corporate_statutory_filings
         WHERE symbol = $1 OR ticker = $1
         ORDER BY period_date DESC NULLS LAST LIMIT 20;`,
        [sym]
      );
      const transcripts = res.rows.map(r => ({
        quarter: r.period_type || r.fiscal_year || 'Latest',
        fiscalYear: r.fiscal_year,
        date: r.period_date ? new Date(r.period_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        title: `${sym} Official Statutory Filing (${r.fiscal_year || 'FY26'} ${r.period_type || 'Audited'})`,
        category: 'STATUTORY_FILING',
        officialSource: 'BSE / NSE Corporate Repository (MCA Schedule III)',
        pdfUrl: `https://www.bseindia.com/corporates/ann.html?scrip=${encodeURIComponent(sym)}`,
        status: 'Verified Official Filing',
      }));
      return json({ success: true, symbol: sym, count: transcripts.length, transcripts });
    }

    // 11. Announcements: /api/filings/:symbol/announcements
    const annMatch = pathname.match(/^\/filings\/([^/]+)\/announcements$/);
    if (annMatch) {
      const sym = decodeURIComponent(annMatch[1]).toUpperCase();
      const pool = getDb(env);
      const res = await pool.query(
        `SELECT id, symbol, ticker, fiscal_year, period_type, period_date, metadata, created_at
         FROM corporate_statutory_filings
         WHERE symbol = $1 OR ticker = $1
         ORDER BY period_date DESC NULLS LAST LIMIT 20;`,
        [sym]
      );
      const announcements = res.rows.map(r => ({
        id: `ANN-${sym}-${r.id}`,
        date: r.period_date ? new Date(r.period_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        category: 'Statutory Disclosure',
        subject: `${sym} ${r.fiscal_year || ''} ${r.period_type || ''} XBRL Corporate Filing`,
        exchange: 'BSE / NSE',
        attachmentUrl: `https://www.bseindia.com/corporates/ann.html?scrip=${encodeURIComponent(sym)}`,
      }));
      return json({ success: true, symbol: sym, count: announcements.length, announcements });
    }

    // 12. XBRL Status: /api/xbrl/status/:symbol
    const xbrlMatch = pathname.match(/^\/xbrl\/status\/([^/]+)$/);
    if (xbrlMatch) {
      const sym = decodeURIComponent(xbrlMatch[1]).toUpperCase();
      const pool = getDb(env);
      const res = await pool.query(
        `SELECT * FROM corporate_statutory_filings
         WHERE symbol = $1 OR ticker = $1
         ORDER BY period_date DESC NULLS LAST LIMIT 1;`,
        [sym]
      );
      return json({
        success: true,
        symbol: sym,
        filingFound: res.rows.length > 0,
        filing: res.rows[0] || null,
        message: res.rows.length > 0 ? 'Verified XBRL Filing Present' : 'No filing ingested yet',
      });
    }

    // 13. Database Status: /api/db/status
    if (pathname === '/db/status') {
      const pool = getDb(env);
      const cRes = await pool.query('SELECT count(1) as cnt FROM companies;');
      const fRes = await pool.query('SELECT count(1) as cnt FROM financial_statements;');
      return json({
        success: true,
        engine: 'Neon Serverless PostgreSQL (Cloudflare Edge Managed)',
        stocksCount: Number(cRes.rows[0]?.cnt || 0),
        statementsCount: Number(fRes.rows[0]?.cnt || 0),
        timestamp: new Date().toISOString(),
      });
    }

    // 14. Angel One SmartAPI Status: /api/angel/status
    if (pathname === '/angel/status') {
      const hasKey = Boolean(env?.ANGEL_API_KEY && env.ANGEL_API_KEY.length > 5);
      const hasClientCode = Boolean(env?.ANGEL_CLIENT_CODE && env.ANGEL_CLIENT_CODE.length > 3);
      const hasPin = Boolean(env?.ANGEL_PIN && env.ANGEL_PIN.length >= 4);
      const hasTotp = Boolean(env?.ANGEL_TOTP_SECRET && env.ANGEL_TOTP_SECRET.length >= 10);
      const isReady = hasKey && hasClientCode && hasPin && hasTotp;
      return json({
        success: true,
        data: {
          isConfigured: isReady,
          hasApiKey: hasKey,
          hasClientCode,
          hasPin,
          hasTotpSecret: hasTotp,
          platform: 'Cloudflare Pages Functions Edge',
          mode: 'FULL (Mode 3 SNAP_QUOTE)',
          exchanges: ['NSE', 'BSE', 'MCX'],
          statusText: isReady
            ? 'ANGEL ONE SMARTAPI: READY (Cloudflare Edge Env Configured)'
            : 'ANGEL ONE SMARTAPI: STANDBY (Configure variables in Cloudflare Pages settings)',
        },
      });
    }

    // 15. Gateway Quote: /api/v2/quote or /api/angel/quote
    if (pathname === '/v2/quote' || pathname === '/angel/quote') {
      const sym = (url.searchParams.get('symbol') || 'RELIANCE').toUpperCase();
      const pool = getDb(env);
      const res = await pool.query(
        `SELECT symbol, ticker, price, open_price, high_price, low_price, prev_close, volume, change_val, pct_change, source, is_live, updated_at
         FROM market_quotes_latest WHERE symbol = $1 LIMIT 1;`,
        [sym]
      );
      if (res.rows.length > 0) {
        const r = res.rows[0];
        return json({
          success: true,
          data: {
            symbol: sym,
            ticker: r.ticker || sym,
            price: Number(r.price),
            open: Number(r.open_price || r.price),
            high: Number(r.high_price || r.price),
            low: Number(r.low_price || r.price),
            prevClose: Number(r.prev_close || r.price),
            change: Number(r.change_val || 0),
            pctChange: Number(r.pct_change || 0),
            volume: Number(r.volume || 0),
            source: r.source || 'Cloudflare Edge (Neon DB)',
            isLive: Boolean(r.is_live),
            timestamp: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
          },
        });
      }
      return json({
        success: true,
        data: {
          symbol: sym,
          ticker: sym,
          price: null,
          change: 0,
          pctChange: 0,
          isLive: false,
          source: 'Exchange Gateway (Standby)',
          note: 'Live quote unavailable. Awaiting Angel One SmartAPI tick feed.',
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Fallback 404 for unknown API endpoints
    return json({ success: false, error: `Endpoint /api${pathname} not found on Cloudflare Edge API.` }, 404);
  } catch (err) {
    return json({ success: false, error: err.message, stack: err.stack }, 500);
  }
}
