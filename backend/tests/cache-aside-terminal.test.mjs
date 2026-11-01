import test, { after } from 'node:test';
import { getTimescalePool } from '../src/db/timescalePool.js';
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
  assert.ok(tr.livePrice !== undefined, 'Live price field must exist');
  assert.ok(tr.textSentiment, 'Text sentiment must exist');
  assert.ok(tr.textSentiment.score >= 0 && tr.textSentiment.score <= 1, 'Sentiment score must be within [0, 1]');
  assert.ok(tr.ttlSecondsRemaining <= 60 && tr.ttlSecondsRemaining > 0, 'TTL must be <= 60 seconds');

  // 3. 10-Year Granular Financial Statements Hypertable Mapping
  const stmts = res.data.financialStatements;
  assert.ok(Array.isArray(stmts));
  assert.ok(stmts.length >= 10, 'Must have at least 10 years of statements');

  const s = stmts[stmts.length - 1]; // FY25
  // Income Statement
  assert.ok(s.total_revenue > 0, 'total_revenue required');
  assert.ok(s.cost_of_goods_sold >= 0, 'cost_of_goods_sold required');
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

test('Exact Nested Financial Statements Schema & Ordered Chronology (FY16 -> FY25)', async () => {
  const res = await doRequest(app, 'GET', '/api/terminal/stock?ticker=WCIL');
  assert.equal(res.status, 200);

  const stmts = res.data.financial_statements;
  assert.ok(Array.isArray(stmts), 'financial_statements must be an array');
  assert.equal(stmts.length, 10, 'Must have exactly 10 annual statements');

  // Verify chronological ascending order for clean horizontal looping (FY16 -> FY25)
  const expectedYears = ['FY16', 'FY17', 'FY18', 'FY19', 'FY20', 'FY21', 'FY22', 'FY23', 'FY24', 'FY25'];
  for (let i = 0; i < stmts.length; i++) {
    assert.equal(stmts[i].fiscal_year, expectedYears[i]);
    assert.equal(stmts[i].period_type, 'annual');
  }

  // Verify FY25 exact values requested by user for WCIL
  const fy25 = stmts[stmts.length - 1];
  assert.equal(fy25.fiscal_year, 'FY25');
  assert.equal(fy25.period_date, '2025-03-31T00:00:00.000Z');
  assert.equal(fy25.period_type, 'annual');

  // Exact Income Statement values
  assert.equal(fy25.income_statement.total_revenue, 4020.60);
  assert.equal(fy25.income_statement.cost_of_goods_sold, 2814.42);
  assert.equal(fy25.income_statement.gross_profit, 1206.18);
  assert.equal(fy25.income_statement.operating_expenses, 684.20);
  assert.equal(fy25.income_statement.ebitda, 521.98);
  assert.equal(fy25.income_statement.net_income, 669.40);

  // Exact Balance Sheet values
  assert.equal(fy25.balance_sheet.total_assets, 2150.00);
  assert.equal(fy25.balance_sheet.total_liabilities, 650.00);
  assert.equal(fy25.balance_sheet.total_equity, 1500.00);
  assert.equal(fy25.balance_sheet.cash_and_equivalents, 185.30);
  assert.equal(fy25.balance_sheet.short_term_debt, 45.00);
  assert.equal(fy25.balance_sheet.long_term_debt, 210.00);

  // Exact Cash Flow values
  assert.equal(fy25.cash_flow.operating_cash_flow, 412.50);
  assert.equal(fy25.cash_flow.investing_cash_flow, -120.40);
  assert.equal(fy25.cash_flow.financing_cash_flow, -85.00);
  assert.equal(fy25.cash_flow.free_cash_flow, 292.10);
});

test('Quarterly Results Handling: GET /api/terminal/stock?ticker=WCIL&period=quarterly', async () => {
  const res = await doRequest(app, 'GET', '/api/terminal/stock?ticker=WCIL&period=quarterly');
  assert.equal(res.status, 200);
  assert.equal(res.data.period_selected, 'quarterly');

  const qStmts = res.data.financial_statements;
  assert.ok(Array.isArray(qStmts));
  assert.equal(qStmts.length, 8, 'Must return 8 trailing quarters');

  const expectedQuarters = ['Q1FY24', 'Q2FY24', 'Q3FY24', 'Q4FY24', 'Q1FY25', 'Q2FY25', 'Q3FY25', 'Q4FY25'];
  for (let i = 0; i < qStmts.length; i++) {
    assert.equal(qStmts[i].fiscal_year, expectedQuarters[i]);
    assert.equal(qStmts[i].period_type, 'quarterly');
    assert.ok(qStmts[i].income_statement.total_revenue > 0);
    assert.ok(qStmts[i].income_statement.ebitda > 0);
    assert.ok(qStmts[i].income_statement.net_income > 0);
    assert.ok(qStmts[i].balance_sheet.total_assets > 0);
    assert.ok(qStmts[i].cash_flow.operating_cash_flow > 0);
  }

  // Check preloaded dual arrays in payload
  assert.ok(Array.isArray(res.data.annual_statements));
  assert.equal(res.data.annual_statements.length, 10);
  assert.ok(Array.isArray(res.data.quarterly_statements));
  assert.equal(res.data.quarterly_statements.length, 8);
});

test('Multi-Company Uniqueness: WCIL vs RELIANCE vs TCS data are company-specific and distinct', async () => {
  const [wcilRes, relRes, tcsRes] = await Promise.all([
    doRequest(app, 'GET', '/api/terminal/stock?ticker=WCIL'),
    doRequest(app, 'GET', '/api/terminal/stock?ticker=RELIANCE'),
    doRequest(app, 'GET', '/api/terminal/stock?ticker=TCS'),
  ]);

  const wcilRev = wcilRes.data.financial_statements[9].income_statement.total_revenue;
  const relRev = relRes.data.financial_statements[9].income_statement.total_revenue;
  const tcsRev = tcsRes.data.financial_statements[9].income_statement.total_revenue;

  assert.equal(wcilRev, 4020.60);
  assert.notEqual(wcilRev, relRev, 'WCIL revenue must differ from RELIANCE');
  assert.notEqual(relRev, tcsRev, 'RELIANCE revenue must differ from TCS');
  assert.notEqual(wcilRes.data.company.isin, relRes.data.company.isin, 'ISINs must be distinct');
  assert.notEqual(wcilRes.data.company.sector, tcsRes.data.company.sector, 'Sectors must be distinct');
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

after(async () => {
  try {
    await getTimescalePool().end();
  } catch (err) {}
});
