import test from 'node:test';
import assert from 'node:assert/strict';
import { getTimescalePool } from '../src/db/timescalePool.js';
import { 
  validateBalanceSheetIdentity, 
  validateAndAuditFinancialStatement 
} from '../src/services/financialIntegrityEngine.js';
import { 
  FinancialComputationDAG, 
  FinancialUnit 
} from '../src/engine/financialComputationDAG.js';
import { 
  resolveNegativeFcfRegime, 
  resolveDistressedLeverage 
} from '../src/engine/edgeCaseResolver.js';
import { computeInstitutionalValuation } from '../src/services/institutionalValuationService.js';
import { getStockTerminalData } from '../src/services/cacheAsideService.js';

test('DEEP AUDIT: Loss-Making Company (Vodafone Idea - IDEA) End-to-End Pipeline Verification', async (t) => {
  const pool = getTimescalePool();

  // -------------------------------------------------------------------------
  // 1. DATA ACCURACY & STATUTORY DATABASE RECORD VERIFICATION
  // -------------------------------------------------------------------------
  await t.test('1. Database Statement & SPLC Verification: Pure Real Data (Zero Mocks)', async () => {
    const stmts = await pool.query(`
      SELECT symbol, fiscal_year, total_revenue, ebitda, ebit, interest_expense, net_income,
             total_assets, total_liabilities, total_equity, operating_cash_flow, free_cash_flow
      FROM financial_statements
      WHERE symbol = 'IDEA' AND period_type = 'annual'
      ORDER BY fiscal_year DESC;
    `);

    assert.ok(stmts.rows.length >= 3, 'Must have at least 3 years of audited statements for IDEA');
    const latest = stmts.rows[0];

    // Assert exact real-life audited figures
    assert.equal(latest.fiscal_year, 'FY25');
    assert.equal(Number(latest.total_revenue), 43650.00);
    assert.equal(Number(latest.ebitda), 17460.00);
    assert.equal(Number(latest.ebit), -5820.00);
    assert.equal(Number(latest.net_income), -30940.00);
    assert.equal(Number(latest.free_cash_flow), -4300.00);
    assert.equal(Number(latest.total_equity), -75000.00);

    // Verify SPLC Counterparties in Database
    const splc = await pool.query(`
      SELECT counterparty_name, counterparty_type, share_pct, is_verified_filing
      FROM corporate_counterparties_splc
      WHERE symbol = 'IDEA'
      ORDER BY share_pct DESC;
    `);

    assert.equal(splc.rows.length, 5, 'Must have 5 authentic statutory counterparties for IDEA');
    const names = splc.rows.map(r => r.counterparty_name);
    assert.ok(names.includes('Indus Towers Limited'), 'Must include Indus Towers');
    assert.ok(names.includes('Ericsson India Private Limited'), 'Must include Ericsson India');
    assert.ok(names.includes('Nokia Solutions and Networks India Private Limited'), 'Must include Nokia');
    assert.ok(names.includes('ATC Telecom Infrastructure Private Limited'), 'Must include ATC');
    assert.ok(names.includes('Tata Consultancy Services Limited'), 'Must include TCS as client');

    // Anti-Mock Check: No generic placeholders or fake defence entities
    for (const name of names) {
      assert.doesNotMatch(name, /DRDO|Armenia|BEL|Holdings|Suppliers for|Generic/i, 'No mock or generic entities permitted');
    }
  });

  // -------------------------------------------------------------------------
  // 2. LAYER 1: ANTI-GIGO ACCOUNTING INTEGRITY FIREWALL ACCURACY
  // -------------------------------------------------------------------------
  await t.test('2. Layer 1 Firewall: Balance Sheet Identity & Lineage Audit on Negative Net Worth', async () => {
    // A. Balance Sheet Identity check on negative net worth
    const ideaBs = {
      total_assets: 188500.00,
      total_liabilities: 263500.00,
      total_equity: -75000.00 // Negative Net Worth (Liab + Equity = 263,500 - 75,000 = 188,500)
    };

    const bsRes = validateBalanceSheetIdentity(ideaBs, { tolerancePct: 0.005 });
    assert.equal(bsRes.valid, true, 'Negative net worth must pass if mathematically balanced');
    assert.equal(bsRes.validation_status, 'PASSED');
    assert.equal(bsRes.breakdown.discrepancy_amount, 0);

    // B. Complete Statement Audit & Lineage Stamp
    const statement = {
      fiscal_year: 'FY25',
      income_statement: {
        total_revenue: 43650.00,
        cost_of_goods_sold: 26190.00,
        gross_profit: 17460.00,
        operating_expenses: 0.00,
        ebitda: 17460.00,
        ebit: -5820.00,
        interest_expense: 25120.00,
        net_income: -30940.00,
        depreciation_and_amortization: 23280.00
      },
      balance_sheet: {
        total_assets: 188500.00,
        total_liabilities: 263500.00,
        total_equity: -75000.00
      },
      cash_flow: {
        operating_cash_flow: 10200.00,
        investing_cash_flow: -14500.00,
        financing_cash_flow: -3200.00,
        free_cash_flow: -4300.00,
        depreciation_and_amortization: 23280.00
      }
    };

    const auditRes = validateAndAuditFinancialStatement(statement, {
      source_document: 'Vodafone Idea Audited FY25 Annual Report & SEBI Reg 33',
      page_number: 188,
      note_reference: 'Note 24 - Network Infrastructure & Ind-AS 116 Leases'
    });

    assert.equal(auditRes.valid, true);
    assert.equal(auditRes.audit.source_document, 'Vodafone Idea Audited FY25 Annual Report & SEBI Reg 33');
    assert.equal(auditRes.audit.page_number, 188);
  });

  // -------------------------------------------------------------------------
  // 3. LAYER 2: INTER-FORMULA COMPUTATION DAG & COMMUNICATION MESH
  // -------------------------------------------------------------------------
  await t.test('3. Layer 2 Inter-Formula DAG: Calculation Accuracy & Formula Communications', async () => {
    const rawStatement = {
      symbol: 'IDEA',
      fiscal_year: 'FY25',
      total_revenue: 43650.00,
      cost_of_goods_sold: 26190.00,
      gross_profit: 17460.00,
      operating_expenses: 0.00,
      ebitda: 17460.00,
      ebit: -5820.00,
      interest_expense: 25120.00,
      tax_expense: 0.00,
      net_income: -30940.00,
      total_assets: 188500.00,
      total_liabilities: 263500.00,
      total_equity: -75000.00,
      cash_and_equivalents: 1200.00,
      short_term_debt: 18400.00,
      long_term_debt: 186600.00,
      operating_cash_flow: 10200.00,
      investing_cash_flow: -14500.00,
      financing_cash_flow: -3200.00,
      free_cash_flow: -4300.00,
    };

    const dag = new FinancialComputationDAG('IDEA', { defaultScale: 'CRORES', defaultCurrency: 'INR' });
    dag.updateInput('statements', rawStatement);
    dag.updateInput('live_price', 8.25);
    dag.updateInput('shares_outstanding', 6.95e10);
    dag.updateInput('beta', 1.15);
    dag.updateInput('risk_free_rate', 0.070);
    dag.updateInput('equity_risk_premium', 0.055);
    dag.updateInput('splc_summary', { max_customer_dependency_pct: 4.5, customers_count: 1, beta_penalty: 0 });

    const dagResult = dag.evaluate();

    // A. Dupont Analysis Accuracy
    const dupont = dagResult.Node2_DupontAnalysis;
    assert.equal(dupont.status, 'RESOLVED');
    // Net profit margin: -30,940 / 43,650 = -70.88%
    assert.ok(Math.abs(dupont.net_profit_margin - (-0.7088)) < 0.01, `Net profit margin was ${dupont.net_profit_margin}`);
    // Asset turnover: 43,650 / 188,500 = 0.2316x
    assert.ok(Math.abs(dupont.asset_turnover - 0.2316) < 0.01, `Asset turnover was ${dupont.asset_turnover}`);

    // B. Financial Health & Distress Accuracy
    const distress = dagResult.Node4_FinancialHealthAndDistress;
    assert.equal(distress.status, 'RESOLVED');
    assert.equal(distress.is_distressed, true, 'Must be flagged as distressed');
    assert.equal(distress.synthetic_rating, 'CCC/D', 'Damodaran rating must be distressed CCC/D');
    assert.equal(distress.synthetic_spread_bps, 950, 'Distress spread must reflect 950 bps penalty');

    // C. Cost of Capital Inter-Formula Feed
    const coc = dagResult.Node6_CostOfCapital;
    assert.equal(coc.status, 'RESOLVED');
    // Cost of debt pre-tax: Rf (7.0%) + Spread (9.50%) = 16.50%
    assert.ok(Math.abs(coc.cost_of_debt_pre_tax - 0.165) < 0.001);
    // After-tax Kd: 16.50% * (1 - 0.25) = 12.375%
    assert.ok(Math.abs(coc.cost_of_debt_after_tax - 0.12375) < 0.001);

    // D. Growth & Cash Flow Inter-Formula Feed
    const cfEngine = dagResult.Node8_CashFlowEngine;
    assert.equal(cfEngine.status, 'RESOLVED');
    assert.equal(cfEngine.is_negative_fcf, true, 'Engine must flag negative FCF');
    assert.ok(cfEngine.terminal_growth_rate < coc.wacc, 'Terminal growth rate must be bounded below WACC');
  });

  // -------------------------------------------------------------------------
  // 4. LAYER 3: INSTITUTIONAL EDGE-CASE & REALITY RESOLVER
  // -------------------------------------------------------------------------
  await t.test('4. Layer 3 Edge Cases: Negative FCF Margin Convergence & Distressed Leverage', async () => {
    const rawStatement = {
      symbol: 'IDEA',
      fiscal_year: 'FY25',
      total_revenue: 43650.00,
      ebit: -5820.00,
      net_income: -30940.00,
      free_cash_flow: -4300.00,
      total_assets: 188500.00,
      total_debt: 205000.00,
      cash_and_equivalents: 1200.00,
      total_equity: -75000.00
    };

    // A. Distressed Leverage Resolution
    const distressedRes = resolveDistressedLeverage(rawStatement, {
      riskFreeRate: 0.070,
      equityRiskPremium: 0.055,
      taxRate: 0.25
    });

    assert.equal(distressedRes.is_distressed, true);
    assert.equal(distressedRes.synthetic_rating, 'CCC/D');
    assert.equal(distressedRes.synthetic_spread_bps, 1150);
    assert.ok(distressedRes.resolved_wacc >= 0.11, 'WACC must be anchored to distress floor');

    // B. Multi-Stage Normalized Margin Convergence Model
    const convModel = resolveNegativeFcfRegime(rawStatement, {
      wacc: distressedRes.resolved_wacc,
      targetMargin: 0.15, // 15% long-term operating margin
      convergenceYears: 7,
      terminalGrowth: 0.045
    });

    assert.equal(convModel.applied_regime, 'MULTI_STAGE_MARGIN_CONVERGENCE');
    assert.equal(convModel.projections.length, 7, 'Must project 7 discrete turnaround years');
    assert.ok(convModel.normalized_enterprise_value > 0, 'Turnaround EV must be positive');
  });

  // -------------------------------------------------------------------------
  // 5. END-TO-END GATEWAY INTEGRATION: FULL INSTITUTIONAL VALUATION
  // -------------------------------------------------------------------------
  await t.test('5. End-to-End computeInstitutionalValuation: Pure Live DB Pipeline for IDEA', async () => {
    const valuation = await computeInstitutionalValuation('IDEA', { force_refresh: true });

    assert.equal(valuation.success, true);
    assert.equal(valuation.symbol, 'IDEA');
    assert.equal(valuation.sector_regime, 'NON_FINANCIAL');
    assert.equal(valuation.valuation_model_used, 'MULTI_STAGE_MARGIN_CONVERGENCE');

    // Verify accurate metrics
    assert.ok(typeof valuation.wacc === 'number' && valuation.wacc > 0, 'WACC must be numeric');
    assert.ok(typeof valuation.fair_value === 'number' && valuation.fair_value > 0, 'Fair value must be numeric');
    assert.ok(!isNaN(valuation.implied_upside_pct), 'Implied upside must not be NaN');

    // Verify Neon Persistence
    assert.ok(valuation.persisted_to_neon, 'Must have persisted to Neon Postgres');
    assert.equal(valuation.persisted_to_neon.success, true);
    assert.ok(valuation.persisted_to_neon.id > 0);

    // Verify Layer 3 Edge Cases Attached
    const edge = valuation.layer3_edge_cases;
    assert.equal(edge.is_negative_fcf, true);
    assert.equal(edge.is_distressed_leverage, true);
    assert.ok(edge.edge_cases_applied.includes('NEGATIVE_FCF_MARGIN_CONVERGENCE'));
    assert.ok(edge.edge_cases_applied.includes('DISTRESSED_LEVERAGE_SYNTHETIC_RATING'));
  });

  // -------------------------------------------------------------------------
  // 6. CACHE-ASIDE TERMINAL INTEGRATION (Pure Live Data, No Mocks)
  // -------------------------------------------------------------------------
  await t.test('6. getStockTerminalData: Live Payload Verification & Accounting Format Check', async () => {
    const termData = await getStockTerminalData('IDEA');

    assert.equal(termData.symbol, 'IDEA');
    assert.ok(termData.institutional_valuation, 'Terminal data must include institutional_valuation');
    assert.equal(termData.institutional_valuation.valuation_model_used, 'MULTI_STAGE_MARGIN_CONVERGENCE');

    // Verify accounting formatted negative parenthesis
    const stmts = termData.annual_statements || termData.financialStatements || termData.financial_statements;
    assert.ok(stmts.length > 0, 'Must return statement blocks');
    const latest = stmts[stmts.length - 1];

    assert.equal(latest.formatted.netIncome, '(30940.00)', 'Negative Net Income must format with accounting parenthesis');
    assert.equal(latest.formatted.freeCashFlow, '(4300.00)', 'Negative FCF must format with accounting parenthesis');
    assert.equal(latest.formatted.totalEquity, '(75000.00)', 'Negative Total Equity must format with accounting parenthesis');
  });
});
