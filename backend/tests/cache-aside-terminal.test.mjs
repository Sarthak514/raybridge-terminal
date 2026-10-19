import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const app = createApp();

function doRequest(app, method, url, body = null) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const headers = { 'Content-Type': 'application/json' };
      const opts = { method, headers };
      if (body) opts.body = JSON.stringify(body);

      fetch('http://127.0.0.1:' + port + url, opts)
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          server.close(() => resolve({ status: res.status, data: json }));
        })
        .catch((err) => {
          server.close(() => reject(err));
        });
    });
  });
}

test('Cache-Aside Architecture: GET /api/terminal/stock?ticker=TCS executes cache miss ingestion and returns granular schema', async () => {
  const res = await doRequest(app, 'GET', '/api/terminal/stock?ticker=TCS');
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.ticker, 'TCS');

  // 1. Structural Company Metadata
  const comp = res.data.company;
  assert.ok(comp, 'Company metadata must exist');
  assert.equal(comp.symbol, 'TCS');
  assert.ok(comp.company_name.includes('Tata Consultancy Services'));
  assert.ok(comp.sector.includes('IT Software'));

  // 2. Real-Time Transient Layer (< 60s TTL)
  const tr = res.data.transient;
  assert.ok(tr, 'Transient snapshot must exist');
  assert.ok(tr.livePrice > 0, 'Live price must be positive');
  assert.ok(tr.textSentiment, 'Text sentiment must exist');
  assert.ok(tr.textSentiment.score >= 0 && tr.textSentiment.score <= 1, 'Sentiment score must be within [0, 1]');
  assert.ok(tr.ttlSecondsRemaining <= 60 && tr.ttlSecondsRemaining > 0, 'TTL must be <= 60 seconds');

  // 3. 10-Year Granular Financial Statements Hypertable Mapping
  const stmts = res.data.financialStatements;
  assert.ok(Array.isArray(stmts));
  assert.equal(stmts.length, 10, 'Must have exactly 10 years of statements');

  const s = stmts[stmts.length - 1]; // FY25
  // Income Statement
  assert.ok(s.total_revenue > 0, 'total_revenue required');
  assert.ok(s.cost_of_goods_sold > 0, 'cost_of_goods_sold required');
  assert.ok(s.gross_profit > 0, 'gross_profit required');
  assert.ok(s.operating_expenses > 0, 'operating_expenses required');
  assert.ok(s.ebitda > 0, 'ebitda required');
  assert.ok(s.ebit > 0, 'ebit required');
  assert.ok(s.interest_expense >= 0, 'interest_expense required');
  assert.ok(s.tax_expense >= 0, 'tax_expense required');
  assert.ok(s.net_income > 0, 'net_income required');
  assert.equal(s.net_income, s.pat_cr, 'net_income must equal pat_cr');

  // Balance Sheet
  assert.ok(s.total_assets > 0, 'total_assets required');
  assert.ok(s.total_liabilities > 0, 'total_liabilities required');
  assert.ok(s.total_equity > 0, 'total_equity required');
  assert.ok(s.cash_and_equivalents >= 0, 'cash_and_equivalents required');
  assert.ok(s.inventory >= 0, 'inventory required');
  assert.ok(s.net_receivables >= 0, 'net_receivables required');
  assert.ok(s.short_term_debt >= 0, 'short_term_debt required');
  assert.ok(s.long_term_debt >= 0, 'long_term_debt required');

  // Cash Flow
  assert.ok(s.operating_cash_flow > 0, 'operating_cash_flow required');
  assert.ok(s.free_cash_flow !== undefined, 'free_cash_flow required');

  // Valuation
  assert.ok(s.pe_ratio > 0, 'pe_ratio required');
  assert.ok(s.pb_ratio > 0, 'pb_ratio required');
  assert.ok(s.ev_ebitda > 0, 'ev_ebitda required');

  // Accounting formatting
  assert.ok(s.formatted, 'formatted fields required');
  assert.ok(s.formatted.revenue, 'formatted revenue required');
});

test('Cache-Aside Architecture: Repeat request for TCS hits cache', async () => {
  const res = await doRequest(app, 'GET', '/api/terminal/stock?ticker=TCS');
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.cacheStatus, 'CACHE_HIT');
});

test('Transient In-Memory Cache: GET /api/terminal/cache/stats returns 60s TTL config', async () => {
  const res = await doRequest(app, 'GET', '/api/terminal/cache/stats');
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.transientCache.defaultTtlSeconds, 60);
  assert.ok(res.data.transientCache.totalKeys >= 1);
});

test('TimescaleDB Connectivity: GET /api/terminal/db/health confirms pg driver', async () => {
  const res = await doRequest(app, 'GET', '/api/terminal/db/health');
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.database.driver, 'pg (node-postgres)');
});
