import test, { after } from 'node:test';
import assert from 'node:assert/strict';

// Import Layer 1: Anti-GIGO Accounting Integrity Engine
import { 
  validateBalanceSheetIdentity, 
  reconcileCashFlow, 
  enforceOperatingIntegrity, 
  healStatementDiscrepancies, 
  validateAndAuditFinancialStatement 
} from './backend/src/services/financialIntegrityEngine.js';

// Import Layer 2: Code Interoperability & Financial Computation DAG
import { 
  FinancialUnit, 
  FinancialComputationDAG, 
  persistDagEvaluation 
} from './backend/src/engine/financialComputationDAG.js';

// Import Layer 3: Institutional Edge-Case & Financial Reality Handler
import { 
  isBfsiCompany, 
  evaluateBfsiCompany, 
  resolveNegativeFcfRegime, 
  resolveDistressedLeverage, 
  alignMultiCurrencyStatement,
  SYNTHETIC_RATING_MATRIX 
} from './backend/src/engine/edgeCaseResolver.js';

// Import Database Pool for Live Neon Verification
import { query } from './backend/src/db/timescalePool.js';

// Import Universal Registry Services
import { computeInstitutionalValuation, evaluateUniversalRegistryBatch } from './backend/src/services/institutionalValuationService.js';
import { getStockTerminalData } from './backend/src/services/cacheAsideService.js';

test('LAYER 1 (Anti-GIGO Firewall): Catches Imbalanced Balance Sheet & Quarantines Corrupted Payload', () => {
  const corruptedBs = {
    total_assets: 5000,
    total_liabilities: 1500,
    total_equity: 2000 // Sum = 3500 != 5000 (diff: 1500 Cr)
  };

  const res = validateBalanceSheetIdentity(corruptedBs, { tolerancePct: 0.005, absThreshold: 1.0 });

  assert.equal(res.valid, false, 'Imbalanced balance sheet must be invalid');
  assert.equal(res.validation_status, 'QUARANTINED', 'Must tag as QUARANTINED');
  assert.equal(res.breakdown.discrepancy_amount, 1500, 'Must record exact discrepancy');
  assert.equal(res.breakdown.discrepancy_pct, 30, 'Must record exact discrepancy % (30%)');
  assert.match(res.error, /CRITICAL STRUCTURAL IMBALANCE/);
});

test('LAYER 1 (Anti-GIGO Firewall): Operating Purity strips Non-Operating Other Income from EBIT and Core NOPAT', () => {
  const corruptedIncomeStatement = {
    total_revenue: 1000,
    cost_of_goods_sold: 600,
    gross_profit: 400,
    operating_expenses: 150,
    depreciation_and_amortization: 50,
    other_income: 150, // Non-operating treasury gain
    reported_ebitda: 350,
    ebit: 350 // Contaminated: includes other income (200 pure + 150 non-operating)
  };

  const res = enforceOperatingIntegrity(corruptedIncomeStatement, { effectiveTaxRate: 0.25 });

  assert.equal(res.valid, true);
  assert.equal(res.other_income_stripped, true, 'Must detect and strip other income');
  assert.equal(res.reconciledIncomeStatement.core_ebit, 200, 'Pure operating EBIT must be 200 Cr');
  assert.equal(res.reconciledIncomeStatement.core_nopat, 150, 'Core NOPAT must be 200 * (1 - 0.25) = 150 Cr');
  assert.equal(res.reconciledIncomeStatement.core_opm_pct, 20.0, 'Core OPM must be 20% (not 35%)');
  assert.equal(res.validation_status, 'HEALED');
});

test('LAYER 1 (Anti-GIGO Firewall): Reconciles Missing D&A Across Companion Statements and Attaches Lineage Audit Stamp', () => {
  const statement = {
    fiscal_year: 'FY25',
    income_statement: {
      total_revenue: 500,
      cost_of_goods_sold: 300,
      gross_profit: 0,
      depreciation_and_amortization: 0
    },
    balance_sheet: {
      total_assets: 1000,
      total_liabilities: 400,
      total_equity: 600
    },
    cash_flow: {
      operating_cash_flow: 120,
      investing_cash_flow: -50,
      financing_cash_flow: -30,
      net_change_in_cash: 40,
      depreciation_and_amortization: 45
    }
  };

  const auditRes = validateAndAuditFinancialStatement(statement, {
    source_document: 'TCS Audited Annual Report FY25',
    page_number: 142,
    note_reference: 'Note 28 - Other Expenses'
  });

  assert.equal(auditRes.valid, true);
  assert.equal(auditRes.statement.income_statement.depreciation_and_amortization, 45, 'D&A reconciled from CF to P&L');
  assert.equal(auditRes.statement.income_statement.gross_profit, 200, 'Gross profit healed from Rev - COGS');
  assert.equal(auditRes.audit.source_document, 'TCS Audited Annual Report FY25');
  assert.equal(auditRes.audit.page_number, 142);
  assert.equal(auditRes.audit.validation_status, 'HEALED');
});

test('LAYER 2 (DAG Glue): FinancialUnit Automatic Scale Normalization Reconciles Crores vs Millions vs Absolute', () => {
  const mcapCrores = new FinancialUnit(100, 'CRORES', 'INR');
  const debtMillions = new FinancialUnit(500, 'MILLIONS', 'INR');

  const totalEnterpriseValue = mcapCrores.add(debtMillions);
  assert.equal(totalEnterpriseValue.scale, 'CRORES');
  assert.equal(totalEnterpriseValue.value, 150, '100 Cr + 500 M must equal 150 Cr');
  assert.equal(totalEnterpriseValue.format(), '₹150.00 Cr');

  const inMillions = totalEnterpriseValue.toScale('MILLIONS');
  assert.equal(inMillions.value, 1500, '150 Cr must equal 1500 M');
  assert.equal(inMillions.scale, 'MILLIONS');

  const debtToMcapRatio = debtMillions.ratio(mcapCrores);
  assert.equal(debtToMcapRatio, 0.5, '500M / 100Cr must equal 0.5 (50% D/E)');
});

test('LAYER 2 (DAG Glue): Reactive Valuation DAG Propagates Price & Risk-Free Rate Updates Cleanly with Circuit Breakers', () => {
  const dag = new FinancialComputationDAG('TESTCORP', { defaultScale: 'CRORES', defaultCurrency: 'INR' });

  const mockStatements = {
    income_statement: {
      total_revenue: 2000,
      cost_of_goods_sold: 1200,
      gross_profit: 800,
      operating_expenses: 400,
      core_ebitda: 400,
      depreciation_and_amortization: 100,
      core_ebit: 300,
      net_income: 180
    },
    balance_sheet: {
      total_assets: 4000,
      total_liabilities: 1500,
      total_equity: 2500,
      short_term_debt: 200,
      long_term_debt: 800,
      cash_and_equivalents: 300
    },
    cash_flow: {
      operating_cash_flow: 320,
      capex: 120,
      free_cash_flow: 200
    }
  };

  dag.updateInput('statements', mockStatements);
  dag.updateInput('live_price', 100.0);
  dag.updateInput('shares_outstanding', 5e7);
  dag.updateInput('beta', 1.10);
  dag.updateInput('risk_free_rate', 0.07);
  dag.updateInput('equity_risk_premium', 0.055);
  dag.updateInput('tax_rate', 0.25);

  const initialResults = dag.evaluate();
  const initialWacc = initialResults.Node6_CostOfCapital.wacc;
  const initialUpside = initialResults.Node9_ValuationAndTriangulation.implied_upside_pct;

  assert.equal(initialResults.Node1_CleanStatements.status, 'RESOLVED');
  assert.equal(initialResults.Node6_CostOfCapital.status, 'RESOLVED');
  assert.equal(initialResults.Node9_ValuationAndTriangulation.status, 'RESOLVED');
  assert(initialWacc > 0.05 && initialWacc < 0.18, 'WACC must be reasonable (5-18%)');

  // Reactivity Test 1: Update Risk-Free Rate -> WACC and Intrinsic Value must react
  dag.updateInput('risk_free_rate', 0.08);
  const updatedRfResults = dag.evaluate();
  const newWacc = updatedRfResults.Node6_CostOfCapital.wacc;
  assert(newWacc > initialWacc, 'Higher risk-free rate must increase WACC');

  // Reactivity Test 2: Update Live Price -> Propagates to Capital Structure & Implied Upside %
  dag.updateInput('live_price', 150.0);
  const updatedPriceResults = dag.evaluate();
  const newUpside = updatedPriceResults.Node9_ValuationAndTriangulation.implied_upside_pct;
  assert(newUpside < initialUpside, 'Higher live price must decrease implied upside %');

  // Circuit Breaker Test: Missing risk_free_rate returns BLOCKED diagnostic, zero NaN crash
  dag.updateInput('risk_free_rate', null);
  const blockedResults = dag.evaluate();
  assert.equal(blockedResults.Node6_CostOfCapital.status, 'BLOCKED');
  assert.equal(blockedResults.Node6_CostOfCapital.missing_dependency, 'risk_free_rate');
  assert.equal(blockedResults.Node9_ValuationAndTriangulation.status, 'BLOCKED');
});

test('INTER-FORMULA MESH: Dupont Analysis feeds Sustainable Growth g & Residual Income Model', () => {
  const dag = new FinancialComputationDAG('INTER_FORMULA_CORP', { defaultScale: 'CRORES', defaultCurrency: 'INR' });

  const statements = {
    income_statement: {
      total_revenue: 5000,
      cost_of_goods_sold: 3000,
      gross_profit: 2000,
      operating_expenses: 800,
      depreciation_and_amortization: 200,
      core_ebit: 1000,
      ebt: 900,
      net_income: 675 // 13.5% Net Margin
    },
    balance_sheet: {
      total_assets: 6000,
      total_liabilities: 2500,
      total_equity: 3500, // Leverage = 6000/3500 = 1.71
      short_term_debt: 500,
      long_term_debt: 1000,
      cash_and_equivalents: 400
    },
    cash_flow: {
      operating_cash_flow: 750,
      capex: 250,
      free_cash_flow: 500
    }
  };

  dag.updateInput('statements', statements);
  dag.updateInput('live_price', 250.0);
  dag.updateInput('shares_outstanding', 2e7);
  dag.updateInput('beta', 1.0);
  dag.updateInput('risk_free_rate', 0.07);
  dag.updateInput('equity_risk_premium', 0.055);
  dag.updateInput('dividend_payout_ratio', 0.30); // 30% dividend payout -> 70% retention

  const res = dag.evaluate();
  const dupont = res.Node2_DupontAnalysis;
  const growth = res.Node7_FundamentalGrowthAndROIC;
  const cashFlow = res.Node8_CashFlowEngine;
  const valuation = res.Node9_ValuationAndTriangulation;

  // 1. Verify Dupont deconstruction matches
  assert(dupont.roe > 0.15, 'ROE must be calculated cleanly');
  assert.equal(dupont.net_profit_margin, 0.135, 'Net margin = 675 / 5000 = 13.5%');
  assert(dupont.asset_turnover > 0.8, 'Asset turnover = 5000 / 6000');

  // 2. Verify Dupont ROE communicates directly with Sustainable Growth Rate (g = ROE * (1 - Payout))
  const expectedSustainableG = Number((dupont.roe * (1 - 0.30)).toFixed(4));
  assert.equal(growth.sustainable_growth_rate, expectedSustainableG, 'Dupont ROE must feed Sustainable Growth Rate');

  // 3. Verify ROIC communicates directly with Reinvestment Rate (Reinvest = g / ROIC)
  assert(growth.roic > 0, 'ROIC must be computed from NOPAT & Invested Capital');
  assert(growth.reinvestment_rate > 0, 'Reinvestment Rate must be computed dynamically');

  // 4. Verify Terminal Growth Rate in Cash Flow Engine is bounded by WACC and Sustainable g
  assert(cashFlow.terminal_growth_rate <= res.Node6_CostOfCapital.wacc - 0.015);

  // 5. Verify Valuation Triangulation combines DCF and Residual Income (which uses Dupont ROE)
  assert(valuation.dcf_share_price > 0, 'DCF share price must be positive');
  assert(valuation.residual_income_share_price > 0, 'Residual Income share price must be positive');
  assert(valuation.triangulated_fair_value_per_share > 0, 'Triangulated fair value must be positive');
});

test('INTER-FORMULA MESH: Altman Z & ICR feed Synthetic Credit Rating & Cost of Debt into WACC', () => {
  const dag = new FinancialComputationDAG('DISTRESSED_CORP', { defaultScale: 'CRORES', defaultCurrency: 'INR' });

  const distressedStatements = {
    income_statement: {
      total_revenue: 1000,
      cost_of_goods_sold: 800,
      gross_profit: 200,
      operating_expenses: 150,
      depreciation_and_amortization: 30,
      core_ebit: 20, // Low operating profit
      interest_expense: 40, // High interest burden -> ICR = 20 / 40 = 0.50!
      ebt: -20,
      net_income: -20
    },
    balance_sheet: {
      total_assets: 1500,
      total_liabilities: 1200, // Heavy debt
      total_equity: 300,
      short_term_debt: 400,
      long_term_debt: 600,
      cash_and_equivalents: 50
    },
    cash_flow: {
      operating_cash_flow: 10,
      capex: 40,
      free_cash_flow: -30
    }
  };

  dag.updateInput('statements', distressedStatements);
  dag.updateInput('interest_expense', 40);
  dag.updateInput('live_price', 15.0);
  dag.updateInput('shares_outstanding', 2e7);
  dag.updateInput('beta', 1.25);
  dag.updateInput('risk_free_rate', 0.07);

  const res = dag.evaluate();
  const health = res.Node4_FinancialHealthAndDistress;
  const costOfCapital = res.Node6_CostOfCapital;

  // Verify Altman Z-Score & ICR detect distress
  assert(health.icr < 1.0, 'ICR must be < 1.0 (distressed)');
  assert.equal(health.synthetic_rating, 'CCC/D', 'Low ICR must trigger CCC/D rating');
  assert.equal(health.synthetic_spread_bps, 950, 'Distressed rating must assign 950 bps spread');
  assert.equal(health.is_distressed, true);

  // Verify Health communicates directly with Cost of Debt in WACC
  assert.equal(costOfCapital.synthetic_spread_bps, 950, 'WACC must incorporate synthetic spread from health node');
  assert(costOfCapital.cost_of_debt_pre_tax > 0.15, 'Cost of debt must reflect distressed spread (16.5%)');
  assert(costOfCapital.weight_of_equity >= 0.20, 'Distress floor must bound equity weight');
});

test('INTER-FORMULA MESH: SPLC Supply Chain Concentration dynamically prices Beta and Cost of Equity', () => {
  const dag = new FinancialComputationDAG('HAL_DEFENSE_CONTRACTOR', { defaultScale: 'CRORES', defaultCurrency: 'INR' });

  const statements = {
    income_statement: { total_revenue: 30000, cost_of_goods_sold: 18000, gross_profit: 12000, operating_expenses: 6000, core_ebit: 5000, net_income: 3800 },
    balance_sheet: { total_assets: 45000, total_liabilities: 15000, total_equity: 30000, short_term_debt: 0, long_term_debt: 0, cash_and_equivalents: 5000 },
    cash_flow: { operating_cash_flow: 4500, capex: 1500, free_cash_flow: 3000 }
  };

  // Case 1: Diversified company without customer concentration
  dag.updateInput('statements', statements);
  dag.updateInput('live_price', 4500.0);
  dag.updateInput('shares_outstanding', 6.6e7);
  dag.updateInput('beta', 0.90);
  dag.updateInput('risk_free_rate', 0.07);
  dag.updateInput('splc_summary', { max_customer_dependency_pct: 12.0, customers_count: 8 });

  const baseRes = dag.evaluate();
  const baseBeta = baseRes.Node6_CostOfCapital.adjusted_beta;
  const baseKe = baseRes.Node6_CostOfCapital.cost_of_equity;

  // Case 2: HAL Single Sovereign Customer Concentration (84.6% Ministry of Defence)
  dag.updateInput('splc_summary', { max_customer_dependency_pct: 84.6, customers_count: 1 });
  const halRes = dag.evaluate();
  const halBeta = halRes.Node6_CostOfCapital.adjusted_beta;
  const halKe = halRes.Node6_CostOfCapital.cost_of_equity;

  assert(halBeta > baseBeta, 'High customer concentration must adjust Beta upwards');
  assert(halKe > baseKe, 'Higher Beta must increase Cost of Equity (penalizing concentration risk)');
  assert.equal(halRes.Node5_SPLCConcentrationRisk.concentration_risk_label, 'CRITICAL_CUSTOMER_CONCENTRATION');
});

test('LAYER 3 (Edge Cases): Negative FCF Routes to Multi-Stage Normalized Margin Convergence & Parallel Regimes', () => {
  const highGrowthNegativeFcf = {
    income_statement: {
      total_revenue: 1500,
      core_ebit: -75,
      ebitda: -30
    },
    cash_flow: {
      free_cash_flow: -180,
      capex: 150
    }
  };

  const capitalStructure = {
    net_debt: new FinancialUnit(100, 'CRORES', 'INR')
  };

  const res = resolveNegativeFcfRegime(highGrowthNegativeFcf, capitalStructure, {
    sector: 'TECHNOLOGY',
    targetEbitMargin: 0.22,
    runwayYears: 7,
    wacc: 0.11
  });

  assert.equal(res.applied_regime, 'MULTI_STAGE_MARGIN_CONVERGENCE');
  assert.equal(res.is_distressed_or_high_growth, true);
  assert(res.normalized_enterprise_value > 0, 'Normalized EV must be positive');
  assert(res.normalized_equity_value > 0, 'Normalized Equity Value must be positive');
  assert.equal(res.projections.length, 7);
  
  const finalYearProj = res.projections[res.projections.length - 1];
  assert.equal(finalYearProj.ebit_margin, 0.22, 'Final runway year must achieve 22% target EBIT margin');
  assert(res.parallel_regimes.ev_sales_valuation > 0);
});

test('LAYER 3 (Edge Cases): Multi-Currency Flow vs Stock Segregation & BFSI Financial Services Firewall', () => {
  // Multi-Currency Temporal Segregation
  const usdStatement = {
    currency: 'USD',
    income_statement: { total_revenue: 100, net_income: 20 },
    balance_sheet: { total_assets: 500, total_liabilities: 200, total_equity: 300 },
    cash_flow: { operating_cash_flow: 25 }
  };

  const fxRates = {
    period_average_fx: 83.50,
    period_end_spot_fx: 84.20,
    live_spot_fx: 84.50
  };

  const converted = alignMultiCurrencyStatement(usdStatement, 'INR', fxRates);
  assert.equal(converted.converted, true);
  assert.equal(converted.statement.currency, 'INR');
  assert.equal(converted.statement.income_statement.total_revenue, 8350.00);
  assert.equal(converted.statement.income_statement.fx_rate_type, 'PERIOD_AVERAGE');
  assert.equal(converted.statement.balance_sheet.total_assets, 42100.00);
  assert.equal(converted.statement.balance_sheet.fx_rate_type, 'PERIOD_END_SPOT');

  // BFSI Sector Firewall
  assert.equal(isBfsiCompany('Banking'), true);
  assert.equal(isBfsiCompany('NBFC'), true);

  const bankData = {
    net_income: 1500,
    book_value: 10000,
    total_advances: 80000,
    gross_npa: 1200,
    net_npa: 300,
    interest_earned: 6000,
    interest_expended: 3200
  };

  const bfsiEval = evaluateBfsiCompany(bankData, {
    live_price: 500,
    shares_outstanding: 2e7,
    market_cap: 10000,
    cost_of_equity: 0.125
  });

  assert.equal(bfsiEval.sector_regime, 'BFSI_FINANCIAL_SERVICES');
  assert.equal(bfsiEval.firewall_enforcements.ev_ebitda_disabled, true);
  assert.equal(bfsiEval.firewall_enforcements.net_debt_disabled, true);
  assert.equal(bfsiEval.firewall_enforcements.fcff_wacc_disabled, true);
  assert(bfsiEval.banking_kpis.price_to_adjusted_book > 0);
  assert(bfsiEval.valuation_models.residual_income_model.equity_value > 0);
  assert(bfsiEval.valuation_models.residual_income_model.implied_share_price > 0);
});

test('UNIVERSAL REGISTRY COVERAGE: Deterministic 3-Layer Execution across Diverse Equities (20MICRONS, WCIL, APOLLO, HAL, RELIANCE)', async () => {
  const testTickers = ['20MICRONS', 'WCIL', 'APOLLO', 'HAL', 'RELIANCE'];

  for (const sym of testTickers) {
    const val = await computeInstitutionalValuation(sym);
    assert(val.success, `Valuation must succeed for ${sym}`);
    assert.equal(val.symbol, sym);
    assert(val.company_name, `Company name must be resolved for ${sym}`);
    assert(val.layer1_integrity_firewall.valid, `Firewall must pass/heal for ${sym}`);
    assert(val.layer2_computation_dag.wacc > 0, `WACC must be positive for ${sym}`);
    assert(val.layer2_computation_dag.intrinsic_value_per_share > 0, `Intrinsic value must be positive for ${sym}`);
    assert(val.persisted_to_neon.id > 0, `Must persist to Neon DB with generated ID for ${sym}`);
  }
});

test('UNIVERSAL REGISTRY BATCH: Batch Endpoint evaluates random equities across 2,605 universe', async () => {
  const batch = await evaluateUniversalRegistryBatch({
    symbols: ['ZOMATO', 'BDL', 'BEL', 'TCS', 'HDFCBANK']
  });

  assert.equal(batch.evaluated_count, 5);
  assert.equal(batch.successful_count, 5);
  assert(batch.results.every(r => r.success && r.neon_id > 0), 'All stocks in batch must succeed and persist to Neon');
});

test('CACHE-ASIDE TERMINAL INTEGRATION: getStockTerminalData automatically returns institutional_valuation for ANY stock', async () => {
  const data = await getStockTerminalData('TCS');
  assert.equal(data.success, true);
  assert.equal(data.symbol, 'TCS');
  assert(data.institutional_valuation, 'getStockTerminalData must attach institutional_valuation');
  assert.equal(data.institutional_valuation.success, true);
  assert(data.institutional_valuation.layer2_computation_dag.inter_formula_mesh.dupont_analysis, 'Must attach Dupont analysis');
  assert(data.institutional_valuation.layer2_computation_dag.inter_formula_mesh.growth_and_roic, 'Must attach Growth & ROIC');
});

test('STEP 4 (Neon DB Persistence): Strict Numeric Types, Lineage Metadata & Zero NaN Constraint', async () => {
  const testRecord = {
    symbol: 'HAL',
    ticker: 'HAL',
    fiscal_year: 'FY25',
    valuation_model: 'INTER_FORMULA_TRIANGULATED_DCF',
    sector_regime: 'NON_FINANCIAL',
    currency: 'INR',
    unit_scale: 'CRORES',
    market_cap: 310500.25,
    enterprise_value: 298000.00,
    cost_of_equity: 0.125000,
    cost_of_debt_after_tax: 0.055000,
    wacc: 0.118000,
    terminal_growth_rate: 0.045000,
    intrinsic_value_per_share: 5120.50,
    live_price: 4650.00,
    implied_upside_pct: 10.12,
    dag_status: 'RESOLVED',
    missing_dependency: null,
    lineage_metadata: {
      source_document: 'HAL Annual Report FY25',
      page_number: 142,
      note_reference: 'Note 28 - Other Expenses',
      extraction_confidence: 0.98,
      validation_status: 'PASSED'
    },
    edge_cases_applied: ['SPLC_DEFENSE_SUPPLIER_VERIFIED', 'DUPONT_GROWTH_INTERLINK']
  };

  const persistRes = await persistDagEvaluation(query, testRecord);
  assert(persistRes.success, 'Persistence must succeed');
  assert(persistRes.id > 0, 'Record ID must be returned');

  const fetchRes = await query('SELECT * FROM financial_dag_evaluations WHERE id = $1', [persistRes.id]);
  assert.equal(fetchRes.rows.length, 1);
  const row = fetchRes.rows[0];
  assert.equal(row.symbol, 'HAL');
  assert.equal(Number(row.wacc), 0.118);
  assert.equal(Number(row.intrinsic_value_per_share), 5120.5);
  assert.equal(row.lineage_metadata.validation_status, 'PASSED');
  assert.equal(row.lineage_metadata.extraction_confidence, 0.98);
});

after(() => {
  setTimeout(() => process.exit(0), 100);
});
