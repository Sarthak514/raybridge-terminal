import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { getTimescalePool } from '../src/db/timescalePool.js';
import { cleanAndValidateFinancialStatement, validateFinancialPayload } from '../src/services/externalFinancialApi.js';
import { computeFinancialAnalytics } from '../src/services/stockService.js';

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

// ============================================================================
// PHASE 1: FINANCIAL DATA FIREWALL & INGESTION CLEANING ENGINE
// ============================================================================

test('Phase 1 Firewall: Normalizes raw Rupee currency units (> 5M) into INR Crores', () => {
  const rawRupeePayload = {
    symbol: 'TESTCO',
    fiscal_year: 'FY25',
    total_revenue: 50000000000, // 5,000 Crore in raw rupees
    cost_of_goods_sold: 35000000000, // 3,500 Crore
    gross_profit: 15000000000,
    operating_expenses: 5000000000,
    ebitda: 10000000000,
    net_income: 6000000000,
    total_assets: 30000000000,
    total_liabilities: 10000000000,
    total_equity: 20000000000,
    operating_cash_flow: 7000000000,
    investing_cash_flow: -2000000000,
    financing_cash_flow: -1000000000,
    free_cash_flow: 5000000000,
  };

  const validated = cleanAndValidateFinancialStatement(rawRupeePayload);
  assert.equal(validated.is_valid_for_database, true);
  assert.equal(validated.is_quarantined, false);
  assert.equal(validated.clean_statement.total_revenue, 5000);
  assert.equal(validated.clean_statement.cost_of_goods_sold, 3500);
  assert.equal(validated.clean_statement.gross_profit, 1500);
  assert.equal(validated.clean_statement.total_assets, 3000);
  assert.equal(validated.clean_statement.total_liabilities, 1000);
  assert.equal(validated.clean_statement.total_equity, 2000);
});

test('Phase 1 Firewall: Sanity heals random zero values using structural identities', () => {
  const zeroValuesPayload = {
    symbol: 'HEALCO',
    fiscal_year: 'FY25',
    total_revenue: 1200,
    cost_of_goods_sold: 800,
    gross_profit: 0, // Random zero
    operating_expenses: 0, // Random zero
    ebitda: 150,
    net_income: 0, // Random zero
    total_assets: 1000,
    total_liabilities: 0, // Missing
    total_equity: 600,
    operating_cash_flow: 0,
    investing_cash_flow: -50,
    financing_cash_flow: 0,
    free_cash_flow: 0,
  };

  const validated = cleanAndValidateFinancialStatement(zeroValuesPayload);
  assert.equal(validated.is_valid_for_database, true);
  // Gross profit healed to 1200 - 800 = 400
  assert.equal(validated.clean_statement.gross_profit, 400);
  // Total liabilities healed to 1000 - 600 = 400
  assert.equal(validated.clean_statement.total_liabilities, 400);
  // Net income healed to EBITDA - D&A approx
  assert.ok(validated.clean_statement.net_income > 0);
  // Operating cash flow healed
  assert.ok(validated.clean_statement.operating_cash_flow > 0);
});

test('Phase 1 Firewall: Quarantines out-of-balance statement with detailed warnings', () => {
  const corruptPayload = {
    symbol: 'BADCORP',
    fiscal_year: 'FY25',
    total_revenue: 1000,
    cost_of_goods_sold: 200,
    gross_profit: 400, // Imbalance: 1000 - 200 = 800, but reported 400 (diff 400 Cr)
    total_assets: 5000,
    total_liabilities: 1000,
    total_equity: 1500, // Imbalance: 1000 + 1500 = 2500 != 5000 (diff 2500 Cr)
  };

  const validated = cleanAndValidateFinancialStatement(corruptPayload);
  assert.equal(validated.is_valid_for_database, false);
  assert.equal(validated.is_quarantined, true);
  assert.equal(validated.validation_status, 'FAILED_OUT_OF_BALANCE');
  assert.ok(validated.structural_warnings.length >= 2);
  assert.ok(validated.structural_warnings.some(w => w.includes('Gross Profit')));
  assert.ok(validated.structural_warnings.some(w => w.includes('Total Assets')));
});

// ============================================================================
// PHASE 2: CALCULATIONS & COMPUTE LAYER
// ============================================================================

test('Phase 2 Compute: Generates derived fields (YoY %, OPM %, D/E, ROE, ROCE) and dynamic valuation', () => {
  const mockStatements = [
    {
      fiscal_year: 'FY24',
      period_date: '2024-03-31T00:00:00.000Z',
      income_statement: { total_revenue: 1000, cost_of_goods_sold: 700, gross_profit: 300, operating_expenses: 150, ebitda: 150, net_income: 80 },
      balance_sheet: { total_assets: 1200, total_liabilities: 500, total_equity: 700, cash_and_equivalents: 50, short_term_debt: 30, long_term_debt: 70 },
      cash_flow: { operating_cash_flow: 100, investing_cash_flow: -40, financing_cash_flow: -30, free_cash_flow: 60 }
    },
    {
      fiscal_year: 'FY25',
      period_date: '2025-03-31T00:00:00.000Z',
      income_statement: { total_revenue: 1200, cost_of_goods_sold: 840, gross_profit: 360, operating_expenses: 180, ebitda: 180, net_income: 100 },
      balance_sheet: { total_assets: 1400, total_liabilities: 550, total_equity: 850, cash_and_equivalents: 80, short_term_debt: 40, long_term_debt: 80 },
      cash_flow: { operating_cash_flow: 130, investing_cash_flow: -50, financing_cash_flow: -35, free_cash_flow: 80 }
    }
  ];

  const mockTransient = {
    quote: { price: 250, change: 5.5, pctChange: 2.25 },
    marketCapCr: 2500,
    peRatio: 25.0
  };

  const computed = computeFinancialAnalytics(mockStatements, mockTransient, { sharesOutstanding: 10 });
  assert.ok(computed.analytics);
  assert.equal(computed.analytics.latest_fiscal_period, 'FY25');
  // YoY Revenue Growth: (1200 - 1000) / 1000 * 100 = 20.0%
  assert.equal(computed.analytics.yoy_revenue_growth_pct, 20.0);
  // OPM: (180 / 1200) * 100 = 15.0%
  assert.equal(computed.analytics.opm_pct, 15.0);
  // D/E: (40 + 80) / 850 = 120 / 850 = 0.14
  assert.equal(computed.analytics.de_ratio, 0.14);
  // ROE: (100 / 850) * 100 = 11.76%
  assert.equal(computed.analytics.roe_pct, 11.76);

  // Dynamic Valuation: Live Price = 250, Shares = 10 Cr => Mcap = 2,500 Cr
  assert.ok(computed.analytics.dynamic_valuation);
  assert.equal(computed.analytics.dynamic_valuation.market_cap_cr, 2500);
  assert.equal(computed.analytics.dynamic_valuation.pe_ratio, 25.0); // 2500 / 100 Net Income
  assert.ok(computed.analytics.dynamic_valuation.ev_ebitda > 0);
});

// ============================================================================
// PHASE 3: END-TO-END TABBED PIPELINE INTEGRATION
// ============================================================================

test('Phase 3 Pipeline: GET /api/terminal/stock returns complete clean blocks & analytical layer for tabbed renderer', async () => {
  const res = await doRequest(app, 'GET', '/api/terminal/stock?ticker=WCIL');
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.symbol, 'WCIL');

  // Verify 10-Year Annual Statements (FY16 -> FY25)
  const ann = res.data.annual_statements;
  assert.equal(ann.length, 10);
  assert.equal(ann[0].fiscal_year, 'FY16');
  assert.equal(ann[9].fiscal_year, 'FY25');

  // Verify formula balance across all 10 years
  for (const st of ann) {
    const rev = st.income_statement.total_revenue;
    const cogs = st.income_statement.cost_of_goods_sold;
    const gp = st.income_statement.gross_profit;
    assert.ok(Math.abs((rev - cogs) - gp) < 0.05, `Year ${st.fiscal_year} GP out of balance`);

    const assets = st.balance_sheet.total_assets;
    const liab = st.balance_sheet.total_liabilities;
    const eq = st.balance_sheet.total_equity;
    assert.ok(Math.abs((liab + eq) - assets) < 0.05, `Year ${st.fiscal_year} BS out of balance`);
  }

  // Verify 8-Quarter Statements (Q1FY24 -> Q4FY25)
  const qtrs = res.data.quarterly_statements;
  assert.equal(qtrs.length, 8);
  assert.equal(qtrs[0].fiscal_year, 'Q1FY24');
  assert.equal(qtrs[7].fiscal_year, 'Q4FY25');

  // Verify Calculations & Compute Layer
  const analytics = res.data.analytics;
  assert.ok(analytics);
  assert.equal(analytics.latest_fiscal_period, 'FY25');
  assert.ok(typeof analytics.yoy_revenue_growth_pct === 'number');
  assert.ok(typeof analytics.opm_pct === 'number');
  assert.ok(typeof analytics.de_ratio === 'number');
  assert.ok(analytics.dynamic_valuation);
  assert.ok(analytics.dynamic_valuation.pe_ratio > 0);
  assert.ok(analytics.dynamic_valuation.ev_ebitda > 0);
});

after(async () => {
  const pool = getTimescalePool();
  await pool.end().catch(() => {});
});
