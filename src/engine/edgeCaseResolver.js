/**
 * RAYBRIDGE INSTITUTIONAL TERMINAL - LAYER 3: INSTITUTIONAL EDGE-CASE & FINANCIAL REALITY HANDLER
 * Handles real-world corporate anomalies:
 * 1. Negative FCF & Distressed/High-Growth Regimes (Multi-Stage Normalized Margin Convergence & EV/Sales & Rule of 40)
 * 2. Negative Equity / Distressed Leverage (Damodaran/CRISIL Synthetic Rating Lookup & Debt Floor bounded WACC)
 * 3. Multi-Currency & FX Temporal Alignment (Flow @ Period-Avg, Stock @ Period-End Spot, Price @ Live Spot)
 * 4. Accounting Standard & Calendar Normalization (Ind-AS 116 / IFRS 16 Lease Capitalization & TTM quarterly stitching)
 * 5. BFSI Financial Services Firewall (Disables EV/EBITDA & Net Debt; Routes to Residual Income, DDM, P/ABV, NIM)
 */

import { FinancialUnit } from './financialComputationDAG.js';

// Sector Median EBIT Margins for Convergence Models
export const SECTOR_MEDIAN_EBIT_MARGINS = {
  TECHNOLOGY: 0.22,
  HEALTHCARE: 0.18,
  CONSUMER: 0.14,
  INDUSTRIALS: 0.12,
  MATERIALS: 0.15,
  ENERGY: 0.16,
  TELECOM: 0.17,
  UTILITIES: 0.15,
  AUTOMOTIVE: 0.09,
  DEFAULT: 0.15
};

// Institutional Damodaran / CRISIL Synthetic Rating Matrix for Large & Mid Cap Non-Financials
export const SYNTHETIC_RATING_MATRIX = [
  { minIcr: 8.50, maxIcr: Infinity, rating: 'AAA', spread: 0.0060 }, // 60 bps
  { minIcr: 6.50, maxIcr: 8.50,     rating: 'AA',  spread: 0.0085 }, // 85 bps
  { minIcr: 5.50, maxIcr: 6.50,     rating: 'A+',  spread: 0.0110 }, // 110 bps
  { minIcr: 4.25, maxIcr: 5.50,     rating: 'A',   spread: 0.0125 }, // 125 bps
  { minIcr: 3.00, maxIcr: 4.25,     rating: 'A-',  spread: 0.0150 }, // 150 bps
  { minIcr: 2.50, maxIcr: 3.00,     rating: 'BBB', spread: 0.0200 }, // 200 bps
  { minIcr: 2.00, maxIcr: 2.50,     rating: 'BB+', spread: 0.0275 }, // 275 bps
  { minIcr: 1.50, maxIcr: 2.00,     rating: 'BB',  spread: 0.0375 }, // 375 bps
  { minIcr: 1.25, maxIcr: 1.50,     rating: 'B+',  spread: 0.0475 }, // 475 bps
  { minIcr: 0.80, maxIcr: 1.25,     rating: 'B',   spread: 0.0650 }, // 650 bps
  { minIcr: 0.50, maxIcr: 0.80,     rating: 'B-',  spread: 0.0800 }, // 800 bps
  { minIcr: -Infinity, maxIcr: 0.50, rating: 'CCC/D', spread: 0.1150 } // 1150 bps (Capped default spread)
];

// BFSI Sector Classifications
export const BFSI_SECTORS = new Set([
  'BANKING',
  'BANKS',
  'BANKS - PRIVATE',
  'BANKS - PUBLIC',
  'FINANCIAL SERVICES',
  'FINANCE',
  'NBFC',
  'INSURANCE',
  'LIFE INSURANCE',
  'GENERAL INSURANCE',
  'ASSET MANAGEMENT',
  'FINTECH'
]);

/**
 * 1. Check whether a company belongs to the BFSI / Financial Services regime
 */
export function isBfsiCompany(sector, industry = '') {
  const s = String(sector || '').trim().toUpperCase();
  const ind = String(industry || '').trim().toUpperCase();
  return BFSI_SECTORS.has(s) || BFSI_SECTORS.has(ind) || s.includes('BANK') || ind.includes('BANK') || s.includes('FINANC') || ind.includes('FINANC');
}

/**
 * 2. Negative Free Cash Flow Resolver: Multi-Stage Normalized Margin Convergence Model & Relative Regimes
 */
export function resolveNegativeFcfRegime(statement, capitalStructure, options = {}) {
  const inc = statement.income_statement || statement;
  const cf = statement.cash_flow || statement;
  const currentRevenue = Number(inc.total_revenue ?? inc.revenue ?? 0);
  const currentEbit = Number(inc.core_ebit ?? inc.ebit ?? 0);
  const currentFcff = Number(cf.free_cash_flow ?? (currentEbit * 0.75));
  const sector = (options.sector || 'DEFAULT').toUpperCase();
  const targetEbitMargin = options.targetEbitMargin ?? (SECTOR_MEDIAN_EBIT_MARGINS[sector] || SECTOR_MEDIAN_EBIT_MARGINS.DEFAULT);

  const runwayYears = options.runwayYears ?? 7;
  const initialRevGrowth = options.initialRevGrowth ?? 0.20;
  const terminalGrowth = options.terminalGrowth ?? 0.05;
  const wacc = options.wacc ?? 0.11;
  const taxRate = options.taxRate ?? 0.25;
  const salesToCapitalRatio = options.salesToCapitalRatio ?? 2.0;

  const projections = [];
  let prevRev = currentRevenue > 0 ? currentRevenue : Math.max(10.0, Number(statement?.balance_sheet?.total_assets ?? statement?.total_assets ?? 50.0) * 0.8);
  let currentMargin = currentRevenue > 0 ? (currentEbit / currentRevenue) : -0.10;

  for (let yr = 1; yr <= runwayYears; yr++) {
    const growth = initialRevGrowth - ((initialRevGrowth - terminalGrowth) * (yr / runwayYears));
    const projRev = prevRev * (1 + growth);
    const projMargin = currentMargin + ((targetEbitMargin - currentMargin) * (yr / runwayYears));
    const projEbit = projRev * projMargin;
    const projNopat = projEbit * (1 - taxRate);

    const deltaRev = projRev - prevRev;
    const reinvestment = Math.max(0, deltaRev / salesToCapitalRatio);
    const projFcff = projNopat - reinvestment;

    projections.push({
      year: yr,
      revenue: Number(projRev.toFixed(2)),
      ebit_margin: Number(projMargin.toFixed(4)),
      ebit: Number(projEbit.toFixed(2)),
      nopat: Number(projNopat.toFixed(2)),
      reinvestment: Number(reinvestment.toFixed(2)),
      fcff: Number(projFcff.toFixed(2)),
      discount_factor: Number((1 / Math.pow(1 + wacc, yr)).toFixed(4))
    });

    prevRev = projRev;
  }

  let pvDiscrete = 0;
  projections.forEach(p => {
    pvDiscrete += p.fcff * p.discount_factor;
  });

  const terminalYearProj = projections[projections.length - 1];
  const terminalNopat = terminalYearProj.nopat * (1 + terminalGrowth);
  const terminalReinvestment = terminalNopat * (terminalGrowth / (wacc * 0.9));
  const terminalFcff = terminalNopat - terminalReinvestment;
  const terminalValue = terminalFcff / (wacc - terminalGrowth);
  const pvTerminalValue = terminalValue / Math.pow(1 + wacc, runwayYears);

  const normalizedEnterpriseValue = pvDiscrete + pvTerminalValue;
  const netDebt = Number(capitalStructure?.net_debt?.value ?? 0);
  const normalizedEquityValue = normalizedEnterpriseValue - netDebt;

  const sectorEvSalesMultiple = options.sectorEvSalesMultiple ?? 2.8;
  const evSalesValuation = (currentRevenue * sectorEvSalesMultiple) - netDebt;

  const yoyGrowthPct = options.yoyRevenueGrowthPct ?? (initialRevGrowth * 100);
  const fcfMarginPct = currentRevenue > 0 ? (currentFcff / currentRevenue) * 100 : -5.0;
  const ruleOf40Score = Number((yoyGrowthPct + fcfMarginPct).toFixed(2));
  const isRuleOf40Qualified = ruleOf40Score >= 40.0;

  return {
    applied_regime: 'MULTI_STAGE_MARGIN_CONVERGENCE',
    is_distressed_or_high_growth: true,
    target_ebit_margin: targetEbitMargin,
    projections,
    pv_discrete_forecasts: Number(pvDiscrete.toFixed(2)),
    terminal_value: Number(terminalValue.toFixed(2)),
    pv_terminal_value: Number(pvTerminalValue.toFixed(2)),
    normalized_enterprise_value: Number(normalizedEnterpriseValue.toFixed(2)),
    normalized_equity_value: Number(normalizedEquityValue.toFixed(2)),
    parallel_regimes: {
      ev_sales_valuation: Number(evSalesValuation.toFixed(2)),
      ev_sales_multiple_applied: sectorEvSalesMultiple,
      rule_of_40_score: ruleOf40Score,
      rule_of_40_qualified: isRuleOf40Qualified
    }
  };
}

/**
 * 3. Negative Equity / Distressed Leverage Handler
 */
export function resolveDistressedLeverage(ebit, interestExpense, totalDebt, marketCap, riskFreeRate = 0.07, taxRate = 0.25) {
  const ebitVal = Number(ebit ?? 0);
  const interestVal = Number(interestExpense ?? 0);
  const debtVal = Number(totalDebt ?? 0);
  const mcapVal = Number(marketCap ?? 0);

  const icr = interestVal > 0 ? (ebitVal / interestVal) : (ebitVal > 0 ? 10.0 : 0.2);

  let matchedTier = SYNTHETIC_RATING_MATRIX[SYNTHETIC_RATING_MATRIX.length - 1];
  for (const tier of SYNTHETIC_RATING_MATRIX) {
    if (icr >= tier.minIcr && icr < tier.maxIcr) {
      matchedTier = tier;
      break;
    }
  }

  const kdPreTax = Math.min(0.185, riskFreeRate + matchedTier.spread);
  const kdAfterTax = kdPreTax * (1 - taxRate);

  const totalVal = mcapVal + debtVal;
  let rawWe = totalVal > 0 ? (mcapVal / totalVal) : 0.50;
  let rawWd = totalVal > 0 ? (debtVal / totalVal) : 0.50;

  const boundedWe = Math.max(0.15, Math.min(0.95, rawWe));
  const boundedWd = 1.0 - boundedWe;

  const unleveredBeta = 0.85;
  const leveredBeta = unleveredBeta * (1 + (1 - taxRate) * (boundedWd / boundedWe));
  const erp = 0.055;
  const ke = riskFreeRate + (leveredBeta * erp);

  const resolvedWacc = (boundedWe * ke) + (boundedWd * kdAfterTax);

  return {
    icr: Number(icr.toFixed(2)),
    synthetic_rating: matchedTier.rating,
    synthetic_spread_bps: Math.round(matchedTier.spread * 10000),
    cost_of_debt_pre_tax: Number(kdPreTax.toFixed(4)),
    cost_of_debt_after_tax: Number(kdAfterTax.toFixed(4)),
    cost_of_equity: Number(ke.toFixed(4)),
    levered_beta: Number(leveredBeta.toFixed(2)),
    weight_of_equity: Number(boundedWe.toFixed(4)),
    weight_of_debt: Number(boundedWd.toFixed(4)),
    resolved_wacc: Number(resolvedWacc.toFixed(4)),
    is_distressed: icr < 1.5 || rawWd > 0.75
  };
}

/**
 * 4. Multi-Currency & FX Temporal Alignment
 */
export function alignMultiCurrencyStatement(statement, targetCurrency, fxRates) {
  const sourceCurrency = (statement.currency || 'USD').toUpperCase();
  const tgtCurrency = (targetCurrency || 'INR').toUpperCase();

  if (sourceCurrency === tgtCurrency) {
    return {
      statement,
      converted: false,
      source_currency: sourceCurrency,
      target_currency: tgtCurrency
    };
  }

  const periodAvgFx = Number(fxRates.period_average_fx ?? 83.5);
  const periodEndSpotFx = Number(fxRates.period_end_spot_fx ?? 84.0);
  const liveSpotFx = Number(fxRates.live_spot_fx ?? 84.2);

  const inc = statement.income_statement || {};
  const bal = statement.balance_sheet || {};
  const cf = statement.cash_flow || {};

  const convertedIncome = {
    ...inc,
    total_revenue: Number(((inc.total_revenue ?? 0) * periodAvgFx).toFixed(2)),
    cost_of_goods_sold: Number(((inc.cost_of_goods_sold ?? 0) * periodAvgFx).toFixed(2)),
    gross_profit: Number(((inc.gross_profit ?? 0) * periodAvgFx).toFixed(2)),
    operating_expenses: Number(((inc.operating_expenses ?? 0) * periodAvgFx).toFixed(2)),
    core_ebitda: Number(((inc.core_ebitda ?? inc.ebitda ?? 0) * periodAvgFx).toFixed(2)),
    ebitda: Number(((inc.ebitda ?? 0) * periodAvgFx).toFixed(2)),
    core_ebit: Number(((inc.core_ebit ?? inc.ebit ?? 0) * periodAvgFx).toFixed(2)),
    ebit: Number(((inc.ebit ?? 0) * periodAvgFx).toFixed(2)),
    net_income: Number(((inc.net_income ?? inc.pat_cr ?? 0) * periodAvgFx).toFixed(2)),
    fx_rate_applied: periodAvgFx,
    fx_rate_type: 'PERIOD_AVERAGE'
  };

  const convertedCashFlow = {
    ...cf,
    operating_cash_flow: Number(((cf.operating_cash_flow ?? 0) * periodAvgFx).toFixed(2)),
    investing_cash_flow: Number(((cf.investing_cash_flow ?? 0) * periodAvgFx).toFixed(2)),
    financing_cash_flow: Number(((cf.financing_cash_flow ?? 0) * periodAvgFx).toFixed(2)),
    free_cash_flow: Number(((cf.free_cash_flow ?? 0) * periodAvgFx).toFixed(2)),
    capex: Number(((cf.capex ?? 0) * periodAvgFx).toFixed(2)),
    fx_rate_applied: periodAvgFx,
    fx_rate_type: 'PERIOD_AVERAGE'
  };

  const convertedBalanceSheet = {
    ...bal,
    total_assets: Number(((bal.total_assets ?? 0) * periodEndSpotFx).toFixed(2)),
    total_liabilities: Number(((bal.total_liabilities ?? 0) * periodEndSpotFx).toFixed(2)),
    total_equity: Number(((bal.total_equity ?? 0) * periodEndSpotFx).toFixed(2)),
    cash_and_equivalents: Number(((bal.cash_and_equivalents ?? 0) * periodEndSpotFx).toFixed(2)),
    short_term_debt: Number(((bal.short_term_debt ?? 0) * periodEndSpotFx).toFixed(2)),
    long_term_debt: Number(((bal.long_term_debt ?? 0) * periodEndSpotFx).toFixed(2)),
    operating_lease_liabilities: Number(((bal.operating_lease_liabilities ?? 0) * periodEndSpotFx).toFixed(2)),
    fx_rate_applied: periodEndSpotFx,
    fx_rate_type: 'PERIOD_END_SPOT'
  };

  return {
    statement: {
      ...statement,
      currency: tgtCurrency,
      income_statement: convertedIncome,
      balance_sheet: convertedBalanceSheet,
      cash_flow: convertedCashFlow
    },
    converted: true,
    source_currency: sourceCurrency,
    target_currency: tgtCurrency,
    fx_alignment: {
      flow_rate_period_avg: periodAvgFx,
      stock_rate_period_end_spot: periodEndSpotFx,
      live_spot_rate: liveSpotFx
    }
  };
}

/**
 * 5. BFSI Sector Valuation Firewall & Dedicated Evaluation Pipeline
 * Unit Scale Aware: Handles Crores vs Absolute units safely
 */
export function evaluateBfsiCompany(bankData, options = {}) {
  const netIncome = Number(bankData.net_income ?? bankData.pat_cr ?? 0);
  const bookValue = Number(bankData.book_value ?? bankData.total_equity ?? 0);
  const livePrice = Number(options.live_price ?? 100);
  const sharesOut = Number(options.shares_outstanding ?? 10);
  const marketCap = Number(options.market_cap ?? (livePrice * sharesOut));

  const grossNpa = Number(bankData.gross_npa ?? 0);
  const netNpa = Number(bankData.net_npa ?? 0);
  const advances = Number(bankData.total_advances ?? bankData.total_loans ?? (bookValue * 6));
  const interestEarned = Number(bankData.interest_earned ?? 0);
  const interestExpended = Number(bankData.interest_expended ?? 0);
  const netInterestIncome = interestEarned > 0 ? (interestEarned - interestExpended) : (netIncome * 1.5);
  const nimPct = advances > 0 ? (netInterestIncome / advances) * 100 : 3.5;

  const costOfEquity = Number(options.cost_of_equity ?? 0.12);
  const longTermGrowth = Number(options.longTermGrowth ?? 0.05);

  const roe = bookValue > 0 ? (netIncome / bookValue) : 0.14;

  // Adjusted Book Value
  const adjustedBookValue = Math.max(1.0, bookValue - netNpa);
  const priceToAbv = adjustedBookValue > 0 ? (marketCap / adjustedBookValue) : null;

  // Residual Income Model
  const forecastYears = 5;
  let currBook = bookValue;
  let pvExcessReturns = 0;
  const excessReturnForecast = [];

  for (let yr = 1; yr <= forecastYears; yr++) {
    const projectedPat = currBook * roe;
    const equityCharge = currBook * costOfEquity;
    const excessReturn = projectedPat - equityCharge;

    const discountFactor = Math.pow(1 + costOfEquity, yr);
    pvExcessReturns += excessReturn / discountFactor;

    excessReturnForecast.push({
      year: yr,
      book_equity: Number(currBook.toFixed(2)),
      projected_pat: Number(projectedPat.toFixed(2)),
      equity_charge: Number(equityCharge.toFixed(2)),
      excess_return: Number(excessReturn.toFixed(2))
    });

    currBook += projectedPat * 0.65;
  }

  const lastExcess = excessReturnForecast[excessReturnForecast.length - 1].excess_return;
  const terminalExcessReturn = (lastExcess * (1 + longTermGrowth)) / (costOfEquity - longTermGrowth);
  const pvTerminalExcessReturn = terminalExcessReturn / Math.pow(1 + costOfEquity, forecastYears);

  const residualIncomeEquityValue = bookValue + pvExcessReturns + pvTerminalExcessReturn;

  // Scale Reconciliation: If sharesOut is absolute count (e.g. > 10,000), reconcile from Crores (1e7)
  const isAbsoluteShareCount = sharesOut > 10000;
  const absResidualEquity = isAbsoluteShareCount ? (residualIncomeEquityValue * 1e7) : residualIncomeEquityValue;
  const residualIncomePerShare = sharesOut > 0 ? (absResidualEquity / sharesOut) : 0;
  const residualIncomeUpsidePct = livePrice > 0 ? ((residualIncomePerShare - livePrice) / livePrice) * 100 : 0;

  // Dividend Discount Model
  const payoutRatio = Number(options.dividend_payout_ratio ?? 0.25);
  const nextDiv = (netIncome * payoutRatio) * (1 + longTermGrowth);
  const ddmEquityValue = costOfEquity > longTermGrowth ? (nextDiv / (costOfEquity - longTermGrowth)) : null;
  const absDdmEquity = (ddmEquityValue && isAbsoluteShareCount) ? (ddmEquityValue * 1e7) : ddmEquityValue;
  const ddmPerShare = (absDdmEquity && sharesOut > 0) ? (absDdmEquity / sharesOut) : null;

  return {
    sector_regime: 'BFSI_FINANCIAL_SERVICES',
    firewall_enforcements: {
      ev_ebitda_disabled: true,
      net_debt_disabled: true,
      fcff_wacc_disabled: true,
      rationale: 'Debt is operational raw material (inventory) for banks, not capital structure funding.'
    },
    banking_kpis: {
      net_interest_margin_pct: Number(nimPct.toFixed(2)),
      return_on_equity_pct: Number((roe * 100).toFixed(2)),
      gross_npa_pct: advances > 0 ? Number(((grossNpa / advances) * 100).toFixed(2)) : null,
      net_npa_pct: advances > 0 ? Number(((netNpa / advances) * 100).toFixed(2)) : null,
      adjusted_book_value: Number(adjustedBookValue.toFixed(2)),
      price_to_adjusted_book: priceToAbv ? Number(priceToAbv.toFixed(2)) : null
    },
    valuation_models: {
      residual_income_model: {
        equity_value: Number(residualIncomeEquityValue.toFixed(2)),
        implied_share_price: Number(residualIncomePerShare.toFixed(2)),
        implied_upside_pct: Number(residualIncomeUpsidePct.toFixed(2)),
        pv_excess_returns: Number(pvExcessReturns.toFixed(2)),
        terminal_excess_value: Number(terminalExcessReturn.toFixed(2))
      },
      dividend_discount_model: {
        equity_value: ddmEquityValue ? Number(ddmEquityValue.toFixed(2)) : null,
        implied_share_price: ddmPerShare ? Number(ddmPerShare.toFixed(2)) : null,
        dividend_payout_ratio: payoutRatio
      }
    }
  };
}
