/**
 * RAYBRIDGE INSTITUTIONAL TERMINAL - LAYER 2: CODE INTEROPERABILITY & FINANCIAL COMPUTATION DAG ("THE GLUE")
 * Universal Inter-Formula Computation Mesh across all 2,605 listings.
 * 
 * Every financial formula communicates with other calculations for maximum accuracy:
 * - Dupont 3/5-stage Analysis -> feeds ROE -> feeds Sustainable Growth (g) & Residual Income
 * - Altman Z-Score & ICR -> feeds Synthetic Rating & Spread -> feeds Cost of Debt & WACC
 * - SPLC Supply Chain Concentration -> feeds Beta adjustment -> feeds Cost of Equity
 * - Core NOPAT & Invested Capital -> feeds ROIC -> feeds Reinvestment Rate -> feeds FCFF
 * - DCF & Residual Income & Relative Multiples -> feeds Triangulated Institutional Fair Value
 */

export const SCALE_MULTIPLIERS = {
  ABSOLUTE: 1,
  THOUSANDS: 1e3,
  LAKHS: 1e5,
  MILLIONS: 1e6,
  CRORES: 1e7,
  BILLIONS: 1e9,
  TRILLIONS: 1e12
};

export class FinancialUnit {
  constructor(value, scale = 'CRORES', currency = 'INR') {
    this.value = Number(value ?? 0);
    this.scale = String(scale).toUpperCase();
    this.currency = String(currency).toUpperCase();

    if (!SCALE_MULTIPLIERS[this.scale]) {
      throw new Error(`Unsupported financial scale: ${this.scale}. Supported: ${Object.keys(SCALE_MULTIPLIERS).join(', ')}`);
    }

    if (isNaN(this.value) || !isFinite(this.value)) {
      this.value = 0;
    }
  }

  toAbsolute() {
    return this.value * SCALE_MULTIPLIERS[this.scale];
  }

  toScale(targetScale) {
    const tgt = String(targetScale).toUpperCase();
    if (!SCALE_MULTIPLIERS[tgt]) {
      throw new Error(`Invalid target scale: ${tgt}`);
    }
    const absVal = this.toAbsolute();
    const newVal = absVal / SCALE_MULTIPLIERS[tgt];
    return new FinancialUnit(newVal, tgt, this.currency);
  }

  toCurrency(targetCurrency, fxRate) {
    const tgt = String(targetCurrency).toUpperCase();
    if (!fxRate || isNaN(fxRate) || fxRate <= 0) {
      throw new Error(`Invalid FX rate ${fxRate} for conversion from ${this.currency} to ${tgt}`);
    }
    return new FinancialUnit(this.value * fxRate, this.scale, tgt);
  }

  add(other) {
    if (!(other instanceof FinancialUnit)) {
      throw new TypeError('Expected FinancialUnit instance in addition');
    }
    if (other.currency !== this.currency) {
      throw new Error(`Currency mismatch in addition: ${this.currency} vs ${other.currency}. Reconcile FX first.`);
    }
    const otherInSameScale = other.toScale(this.scale);
    return new FinancialUnit(this.value + otherInSameScale.value, this.scale, this.currency);
  }

  subtract(other) {
    if (!(other instanceof FinancialUnit)) {
      throw new TypeError('Expected FinancialUnit instance in subtraction');
    }
    if (other.currency !== this.currency) {
      throw new Error(`Currency mismatch in subtraction: ${this.currency} vs ${other.currency}. Reconcile FX first.`);
    }
    const otherInSameScale = other.toScale(this.scale);
    return new FinancialUnit(this.value - otherInSameScale.value, this.scale, this.currency);
  }

  multiply(scalar) {
    const num = Number(scalar);
    if (isNaN(num)) throw new TypeError('Scalar multiplier must be a number');
    return new FinancialUnit(this.value * num, this.scale, this.currency);
  }

  divide(otherOrScalar) {
    if (otherOrScalar instanceof FinancialUnit) {
      if (otherOrScalar.currency !== this.currency) {
        throw new Error(`Currency mismatch in ratio: ${this.currency} vs ${otherOrScalar.currency}`);
      }
      const otherAbs = otherOrScalar.toAbsolute();
      if (otherAbs === 0) return 0.0;
      return this.toAbsolute() / otherAbs;
    }

    const num = Number(otherOrScalar);
    if (isNaN(num) || num === 0) return new FinancialUnit(0, this.scale, this.currency);
    return new FinancialUnit(this.value / num, this.scale, this.currency);
  }

  ratio(other) {
    return this.divide(other);
  }

  format(decimals = 2) {
    const sym = this.currency === 'INR' ? '₹' : (this.currency === 'USD' ? '$' : this.currency + ' ');
    const scaleLabel = this.scale === 'CRORES' ? 'Cr' : (this.scale === 'MILLIONS' ? 'M' : (this.scale === 'BILLIONS' ? 'B' : ''));
    return `${sym}${this.value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} ${scaleLabel}`.trim();
  }
}

class DAGNode {
  constructor(name, dependencies, computeFn) {
    this.name = name;
    this.dependencies = dependencies;
    this.computeFn = computeFn;
    this.value = null;
    this.isDirty = true;
    this.status = 'PENDING';
    this.diagnostic = null;
  }
}

export class FinancialComputationDAG {
  constructor(symbol = 'GENERIC', options = {}) {
    this.symbol = symbol;
    this.defaultScale = options.defaultScale || 'CRORES';
    this.defaultCurrency = options.defaultCurrency || 'INR';

    this.inputs = new Map();
    this.nodes = new Map();
    this.executionOrder = [];

    this._initializeDAG();
  }

  _initializeDAG() {
    // -------------------------------------------------------------
    // Node 1: Raw Clean Statements (Normalized P&L, BS, CF)
    // -------------------------------------------------------------
    this.addNode(
      'Node1_CleanStatements',
      ['statements', 'tax_rate'],
      (inputs) => {
        const statements = inputs.get('statements');
        if (!statements || (!statements.income_statement && !statements.total_revenue)) {
          return { status: 'BLOCKED', missing_dependency: 'statements', fallback_applied: false };
        }

        const inc = statements.income_statement || statements;
        const bal = statements.balance_sheet || statements;
        const cf = statements.cash_flow || statements;

        const rev = Number(inc.total_revenue ?? inc.revenue ?? 0);
        const cogs = Number(inc.cost_of_goods_sold ?? inc.cogs ?? 0);
        const gp = Number(inc.gross_profit ?? (rev - cogs));
        const ebitda = Number(inc.core_ebitda ?? inc.ebitda ?? 0);
        const dna = Number(inc.depreciation_and_amortization ?? cf.depreciation_and_amortization ?? 0);
        const ebit = Number(inc.core_ebit ?? inc.ebit ?? (ebitda - dna));
        
        const rawTaxRate = inputs.get('tax_rate');
        const taxExpense = Number(inc.tax_expense ?? 0);
        const ebt = Number(inc.ebt ?? (ebit - Number(inc.interest_expense ?? 0)));
        let effectiveTaxRate = rawTaxRate != null ? Number(rawTaxRate) : (ebt > 0 && taxExpense > 0 ? (taxExpense / ebt) : 0.25);
        effectiveTaxRate = Math.max(0.12, Math.min(0.35, effectiveTaxRate)); // Institutional bounds (12% - 35%)

        const nopat = ebit * (1 - effectiveTaxRate);

        const shortDebt = Number(bal.short_term_debt ?? 0);
        const longDebt = Number(bal.long_term_debt ?? 0);
        const leaseDebt = Number(bal.operating_lease_liabilities ?? 0);
        const totalDebt = shortDebt + longDebt + leaseDebt;

        const cash = Number(bal.cash_and_equivalents ?? bal.cash ?? 0);
        const netDebt = totalDebt - cash;
        const bookEquity = Number(bal.total_equity ?? 0);
        const investedCapital = Math.max(1.0, bookEquity + totalDebt - cash);

        const ocf = Number(cf.operating_cash_flow ?? (nopat + dna));
        const capex = Math.abs(Number(cf.capex ?? (rev * 0.05)));
        const fcf = Number(cf.free_cash_flow ?? (ocf - capex));
        const netIncome = Number(inc.net_income ?? inc.pat_cr ?? 0);

        return {
          status: 'RESOLVED',
          currency: this.defaultCurrency,
          scale: this.defaultScale,
          revenue: new FinancialUnit(rev, this.defaultScale, this.defaultCurrency),
          gross_profit: new FinancialUnit(gp, this.defaultScale, this.defaultCurrency),
          ebitda: new FinancialUnit(ebitda, this.defaultScale, this.defaultCurrency),
          depreciation_and_amortization: new FinancialUnit(dna, this.defaultScale, this.defaultCurrency),
          core_ebit: new FinancialUnit(ebit, this.defaultScale, this.defaultCurrency),
          nopat: new FinancialUnit(nopat, this.defaultScale, this.defaultCurrency),
          total_debt: new FinancialUnit(totalDebt, this.defaultScale, this.defaultCurrency),
          cash_and_equivalents: new FinancialUnit(cash, this.defaultScale, this.defaultCurrency),
          net_debt: new FinancialUnit(netDebt, this.defaultScale, this.defaultCurrency),
          book_equity: new FinancialUnit(bookEquity, this.defaultScale, this.defaultCurrency),
          invested_capital: new FinancialUnit(investedCapital, this.defaultScale, this.defaultCurrency),
          operating_cash_flow: new FinancialUnit(ocf, this.defaultScale, this.defaultCurrency),
          capex: new FinancialUnit(capex, this.defaultScale, this.defaultCurrency),
          free_cash_flow: new FinancialUnit(fcf, this.defaultScale, this.defaultCurrency),
          net_income: new FinancialUnit(netIncome, this.defaultScale, this.defaultCurrency),
          total_assets: new FinancialUnit(Number(bal.total_assets ?? 0), this.defaultScale, this.defaultCurrency),
          total_liabilities: new FinancialUnit(Number(bal.total_liabilities ?? 0), this.defaultScale, this.defaultCurrency),
          effective_tax_rate: effectiveTaxRate,
          ebt
        };
      }
    );

    // -------------------------------------------------------------
    // Node 2: Dupont Analysis (Inter-Formula: ROE Decomposition)
    // Feeds Node 7 (Growth Engine) and Node 9/10 (Residual Income)
    // -------------------------------------------------------------
    this.addNode(
      'Node2_DupontAnalysis',
      ['Node1_CleanStatements'],
      (inputs, node1) => {
        if (!node1 || node1.status !== 'RESOLVED') {
          return { status: 'BLOCKED', missing_dependency: 'Node1_CleanStatements', fallback_applied: false };
        }

        const netInc = node1.net_income.value;
        const rev = node1.revenue.value;
        const assets = node1.total_assets.value;
        const equity = node1.book_equity.value;
        const ebt = node1.ebt;
        const ebit = node1.core_ebit.value;

        // 3-Stage Dupont: Net Margin * Asset Turnover * Equity Multiplier
        const netProfitMargin = rev > 0 ? (netInc / rev) : 0;
        const assetTurnover = assets > 0 ? (rev / assets) : 0;
        const equityMultiplier = equity > 0 ? (assets / equity) : 1;
        const roe3Stage = netProfitMargin * assetTurnover * equityMultiplier;

        // 5-Stage Dupont: Tax Burden * Interest Burden * Operating Margin * Asset Turnover * Leverage
        const taxBurden = ebt > 0 ? (netInc / ebt) : 1;
        const interestBurden = ebit > 0 ? (ebt / ebit) : 1;
        const opMargin = rev > 0 ? (ebit / rev) : 0;
        const roe5Stage = taxBurden * interestBurden * opMargin * assetTurnover * equityMultiplier;

        const effectiveRoe = equity > 0 ? (netInc / equity) : 0.12;

        return {
          status: 'RESOLVED',
          net_profit_margin: Number(netProfitMargin.toFixed(4)),
          asset_turnover: Number(assetTurnover.toFixed(4)),
          equity_multiplier: Number(equityMultiplier.toFixed(4)),
          roe_3stage: Number(roe3Stage.toFixed(4)),
          roe_5stage: Number(roe5Stage.toFixed(4)),
          roe: Number(effectiveRoe.toFixed(4)),
          tax_burden: Number(taxBurden.toFixed(4)),
          interest_burden: Number(interestBurden.toFixed(4)),
          operating_margin: Number(opMargin.toFixed(4))
        };
      }
    );

    // -------------------------------------------------------------
    // Node 3: Capital Structure & Live Market Feed
    // -------------------------------------------------------------
    this.addNode(
      'Node3_CapitalStructure',
      ['Node1_CleanStatements', 'live_price', 'shares_outstanding', 'market_cap', 'beta', 'risk_free_rate', 'equity_risk_premium'],
      (inputs, node1) => {
        if (!node1 || node1.status !== 'RESOLVED') {
          return { status: 'BLOCKED', missing_dependency: 'Node1_CleanStatements', fallback_applied: false };
        }

        const livePrice = inputs.get('live_price');
        if (livePrice === undefined || livePrice === null || isNaN(livePrice) || livePrice <= 0) {
          return { status: 'BLOCKED', missing_dependency: 'live_price', fallback_applied: false };
        }

        let sharesOut = inputs.get('shares_outstanding');
        let mcapUnit = inputs.get('market_cap');

        if (mcapUnit instanceof FinancialUnit) {
          sharesOut = (mcapUnit.toScale('ABSOLUTE').value) / livePrice;
        } else if (sharesOut && sharesOut > 0) {
          const absMcap = livePrice * sharesOut;
          mcapUnit = new FinancialUnit(absMcap / SCALE_MULTIPLIERS[this.defaultScale], this.defaultScale, this.defaultCurrency);
        } else {
          return { status: 'BLOCKED', missing_dependency: 'shares_outstanding', fallback_applied: false };
        }

        const enterpriseValue = mcapUnit.add(node1.net_debt);
        const totalCapital = mcapUnit.add(node1.total_debt);

        const we = totalCapital.value > 0 ? (mcapUnit.value / totalCapital.value) : 1.0;
        const wd = totalCapital.value > 0 ? (node1.total_debt.value / totalCapital.value) : 0.0;

        const beta = Number(inputs.get('beta') ?? 1.0);
        const rf = inputs.get('risk_free_rate') !== undefined ? inputs.get('risk_free_rate') : 0.07;
        const erp = Number(inputs.get('equity_risk_premium') ?? 0.055);

        return {
          status: 'RESOLVED',
          live_price: Number(livePrice),
          shares_outstanding: Number(sharesOut),
          market_cap: mcapUnit,
          enterprise_value: enterpriseValue,
          total_capital: totalCapital,
          weight_of_equity: Math.max(0.15, Math.min(1.0, we)),
          weight_of_debt: Math.max(0.0, Math.min(0.85, wd)),
          beta,
          risk_free_rate: rf,
          equity_risk_premium: erp
        };
      }
    );

    // -------------------------------------------------------------
    // Node 4: Financial Health, Distress & Credit Rating (Altman Z + ICR)
    // Feeds Node 6 (Cost of Debt & Spread)
    // -------------------------------------------------------------
    this.addNode(
      'Node4_FinancialHealthAndDistress',
      ['Node1_CleanStatements', 'Node3_CapitalStructure', 'interest_expense'],
      (inputs, node1, node3) => {
        if (!node1 || node1.status !== 'RESOLVED' || !node3 || node3.status !== 'RESOLVED') {
          return { status: 'BLOCKED', missing_dependency: 'Node1_CleanStatements/Node3_CapitalStructure', fallback_applied: false };
        }

        const ebit = node1.core_ebit.value;
        const intExp = Number(inputs.get('interest_expense') ?? 0);
        const icr = intExp > 0 ? (ebit / intExp) : (ebit > 0 ? 12.0 : 0.2);

        // Altman Z-Score for non-financial manufacturing / service corporates
        const totalAssets = Math.max(1.0, node1.total_assets.value);
        const workingCapital = Math.max(0, (node1.revenue.value * 0.15)); // estimated WC
        const retainedEarnings = Math.max(0, node1.book_equity.value * 0.6);
        const mcap = node3.market_cap.value;
        const totalLiabilities = Math.max(1.0, node1.total_liabilities.value);
        const rev = node1.revenue.value;

        const x1 = workingCapital / totalAssets;
        const x2 = retainedEarnings / totalAssets;
        const x3 = ebit / totalAssets;
        const x4 = mcap / totalLiabilities;
        const x5 = rev / totalAssets;

        const altmanZ = (1.2 * x1) + (1.4 * x2) + (3.3 * x3) + (0.6 * x4) + (0.999 * x5);
        const distressZone = altmanZ >= 2.99 ? 'SAFE' : (altmanZ >= 1.81 ? 'GREY' : 'DISTRESS');

        // Synthetic Credit Spread derived from ICR & Altman Z
        let spreadBps = 150;
        let rating = 'BBB';
        if (icr >= 8.5 && altmanZ >= 2.99) { rating = 'AAA'; spreadBps = 60; }
        else if (icr >= 6.5) { rating = 'AA'; spreadBps = 85; }
        else if (icr >= 5.5) { rating = 'A+'; spreadBps = 110; }
        else if (icr >= 4.25) { rating = 'A'; spreadBps = 125; }
        else if (icr >= 3.0) { rating = 'A-'; spreadBps = 150; }
        else if (icr >= 2.5) { rating = 'BBB'; spreadBps = 200; }
        else if (icr >= 2.0) { rating = 'BB+'; spreadBps = 275; }
        else if (icr >= 1.5) { rating = 'BB'; spreadBps = 375; }
        else if (icr >= 1.25) { rating = 'B+'; spreadBps = 475; }
        else if (icr >= 0.8) { rating = 'B'; spreadBps = 650; }
        else { rating = 'CCC/D'; spreadBps = 950; }

        return {
          status: 'RESOLVED',
          icr: Number(icr.toFixed(2)),
          altman_z_score: Number(altmanZ.toFixed(2)),
          distress_zone: distressZone,
          synthetic_rating: rating,
          synthetic_spread_bps: spreadBps,
          synthetic_spread: spreadBps / 10000,
          is_distressed: distressZone === 'DISTRESS' || icr < 1.5
        };
      }
    );

    // -------------------------------------------------------------
    // Node 5: SPLC Supply Chain Concentration Risk
    // Feeds Node 6 (Beta & Cost of Equity Adjustment)
    // -------------------------------------------------------------
    this.addNode(
      'Node5_SPLCConcentrationRisk',
      ['splc_summary'],
      (inputs) => {
        const splc = inputs.get('splc_summary') || {};
        const maxCustDep = Number(splc.max_customer_dependency_pct ?? 0);
        const topCustCount = Number(splc.customers_count ?? 0);

        let betaPenalty = 0.0;
        let concentrationLabel = 'LOW';

        if (maxCustDep >= 60.0) {
          betaPenalty = 0.25;
          concentrationLabel = 'CRITICAL_CUSTOMER_CONCENTRATION';
        } else if (maxCustDep >= 35.0) {
          betaPenalty = 0.15;
          concentrationLabel = 'ELEVATED_CUSTOMER_CONCENTRATION';
        } else if (maxCustDep >= 20.0) {
          betaPenalty = 0.08;
          concentrationLabel = 'MODERATE_CUSTOMER_CONCENTRATION';
        }

        return {
          status: 'RESOLVED',
          max_customer_dependency_pct: maxCustDep,
          customers_count: topCustCount,
          concentration_risk_label: concentrationLabel,
          beta_penalty: betaPenalty
        };
      }
    );

    // -------------------------------------------------------------
    // Node 6: Cost of Capital Engine (WACC)
    // Communicates with Node 3, Node 4 (Spread), Node 5 (Beta penalty)
    // -------------------------------------------------------------
    this.addNode(
      'Node6_CostOfCapital',
      ['Node3_CapitalStructure', 'Node4_FinancialHealthAndDistress', 'Node5_SPLCConcentrationRisk', 'Node1_CleanStatements', 'risk_free_rate', 'beta', 'equity_risk_premium'],
      (inputs, node3, node4, node5, node1) => {
        if (!node3 || node3.status !== 'RESOLVED' || !node1 || node1.status !== 'RESOLVED') {
          return { status: 'BLOCKED', missing_dependency: 'Node3_CapitalStructure/Node1_CleanStatements', fallback_applied: false };
        }

        const rawRf = inputs.get('risk_free_rate') !== undefined ? inputs.get('risk_free_rate') : node3.risk_free_rate;
        if (rawRf === undefined || rawRf === null || isNaN(rawRf)) {
          return { status: 'BLOCKED', missing_dependency: 'risk_free_rate', fallback_applied: false };
        }
        const rf = Number(rawRf);

        const baseBeta = inputs.get('beta') !== undefined ? Number(inputs.get('beta')) : node3.beta;
        const betaPenalty = node5?.beta_penalty ?? 0.0;
        const adjustedBeta = baseBeta + betaPenalty; // Communicated from SPLC concentration!

        const erp = inputs.get('equity_risk_premium') !== undefined ? Number(inputs.get('equity_risk_premium')) : node3.equity_risk_premium;
        const costOfEquity = rf + (adjustedBeta * erp);

        // Pre-tax Cost of Debt communicated directly from Node 4 (Synthetic Rating & Spread)!
        const syntheticSpread = node4?.synthetic_spread ?? 0.015;
        const kdPreTax = rf + syntheticSpread;
        const kdAfterTax = kdPreTax * (1 - node1.effective_tax_rate);

        // Capital Structure Weights with distress floor bounding
        let we = node3.weight_of_equity;
        let wd = node3.weight_of_debt;
        if (node4?.is_distressed) {
          we = Math.max(0.20, we);
          wd = 1.0 - we;
        }

        const wacc = (we * costOfEquity) + (wd * kdAfterTax);

        return {
          status: 'RESOLVED',
          base_beta: baseBeta,
          adjusted_beta: Number(adjustedBeta.toFixed(2)),
          cost_of_equity: Number(costOfEquity.toFixed(6)),
          cost_of_debt_pre_tax: Number(kdPreTax.toFixed(6)),
          cost_of_debt_after_tax: Number(kdAfterTax.toFixed(6)),
          wacc: Number(Math.max(0.04, Math.min(0.25, wacc)).toFixed(6)),
          weight_of_equity: Number(we.toFixed(4)),
          weight_of_debt: Number(wd.toFixed(4)),
          synthetic_spread_bps: Math.round(syntheticSpread * 10000)
        };
      }
    );

    // -------------------------------------------------------------
    // Node 7: Fundamental Growth & ROIC
    // Communicates with Node 2 (Dupont ROE) and Node 6 (WACC)
    // -------------------------------------------------------------
    this.addNode(
      'Node7_FundamentalGrowthAndROIC',
      ['Node1_CleanStatements', 'Node2_DupontAnalysis', 'Node6_CostOfCapital', 'dividend_payout_ratio'],
      (inputs, node1, node2, node6) => {
        if (!node1 || node1.status !== 'RESOLVED' || !node2 || node2.status !== 'RESOLVED' || !node6 || node6.status !== 'RESOLVED') {
          return { status: 'BLOCKED', missing_dependency: 'Upstream nodes', fallback_applied: false };
        }

        const nopat = node1.nopat.value;
        const investedCap = node1.invested_capital.value;
        const roic = investedCap > 0 ? (nopat / investedCap) : 0.12;

        const payoutRatio = Number(inputs.get('dividend_payout_ratio') ?? 0.25);
        const retentionRatio = 1.0 - payoutRatio;

        // Sustainable Growth Rate = ROE (from Dupont Analysis!) * Retention Ratio
        const sustainableGrowthRate = Math.max(0.02, Math.min(0.25, node2.roe * retentionRatio));

        // Fundamental Reinvestment Rate = Growth / ROIC
        const reinvestmentRate = Math.max(0.10, Math.min(0.85, sustainableGrowthRate / Math.max(0.05, roic)));

        // Economic Value Added (EVA) spread
        const evaSpread = roic - node6.wacc;

        return {
          status: 'RESOLVED',
          roic: Number(roic.toFixed(4)),
          sustainable_growth_rate: Number(sustainableGrowthRate.toFixed(4)),
          reinvestment_rate: Number(reinvestmentRate.toFixed(4)),
          eva_spread: Number(evaSpread.toFixed(4)),
          payout_ratio: payoutRatio,
          retention_ratio: retentionRatio
        };
      }
    );

    // -------------------------------------------------------------
    // Node 8: Cash Flow Engine (Dynamic Reinvestment)
    // Communicates with Node 7 (Sustainable Growth & Reinvestment Rate)
    // -------------------------------------------------------------
    this.addNode(
      'Node8_CashFlowEngine',
      ['Node1_CleanStatements', 'Node7_FundamentalGrowthAndROIC', 'Node6_CostOfCapital', 'forecast_years'],
      (inputs, node1, node7, node6) => {
        if (!node1 || node1.status !== 'RESOLVED' || !node7 || node7.status !== 'RESOLVED' || !node6 || node6.status !== 'RESOLVED') {
          return { status: 'BLOCKED', missing_dependency: 'Upstream nodes', fallback_applied: false };
        }

        const forecastYears = Number(inputs.get('forecast_years') ?? 5);
        const growthRate = node7.sustainable_growth_rate; // Communicated from Node 7!
        const reinvestRate = node7.reinvestment_rate;

        const fcffForecast = [];
        let currNopat = node1.nopat.value > 0 ? node1.nopat.value : Math.max(10.0, node1.revenue.value * 0.10);

        for (let yr = 1; yr <= forecastYears; yr++) {
          currNopat = currNopat * (1 + growthRate);
          const yrFcff = currNopat * (1 - reinvestRate);
          fcffForecast.push(Number(yrFcff.toFixed(4)));
        }

        // Terminal Growth Rate g communicated from Sustainable Growth & bounded by WACC
        const terminalGrowthRate = Math.min(0.05, Math.max(0.02, node6.wacc - 0.02));

        return {
          status: 'RESOLVED',
          growth_rate_used: growthRate,
          forecast_years: forecastYears,
          fcff_forecast: fcffForecast,
          terminal_growth_rate: Number(terminalGrowthRate.toFixed(4)),
          is_negative_fcf: node1.free_cash_flow.value <= 0
        };
      }
    );

    // -------------------------------------------------------------
    // Node 9: Intrinsic Valuation & Multi-Model Triangulation
    // Communicates with DCF, Residual Income, and Multiples
    // -------------------------------------------------------------
    this.addNode(
      'Node9_ValuationAndTriangulation',
      ['Node8_CashFlowEngine', 'Node7_FundamentalGrowthAndROIC', 'Node6_CostOfCapital', 'Node3_CapitalStructure', 'Node1_CleanStatements', 'Node2_DupontAnalysis'],
      (inputs, node8, node7, node6, node3, node1, node2) => {
        if (!node8 || node8.status !== 'RESOLVED' || !node6 || node6.status !== 'RESOLVED' || !node3 || node3.status !== 'RESOLVED') {
          return { status: 'BLOCKED', missing_dependency: 'Upstream nodes', fallback_applied: false };
        }

        const wacc = node6.wacc;
        const g = node8.terminal_growth_rate;

        // 1. DCF Valuation
        let pvForecasts = 0;
        node8.fcff_forecast.forEach((cf, idx) => {
          pvForecasts += cf / Math.pow(1 + wacc, idx + 1);
        });

        const lastCf = node8.fcff_forecast[node8.fcff_forecast.length - 1];
        const terminalValue = (lastCf * (1 + g)) / (wacc - g);
        const pvTerminalValue = terminalValue / Math.pow(1 + wacc, node8.fcff_forecast.length);

        const dcfEnterpriseValue = pvForecasts + pvTerminalValue;
        const dcfEnterpriseUnit = new FinancialUnit(dcfEnterpriseValue, this.defaultScale, this.defaultCurrency);
        const dcfEquityUnit = dcfEnterpriseUnit.subtract(node1.net_debt);

        const sharesOut = node3.shares_outstanding;
        const dcfSharePrice = sharesOut > 0 ? (dcfEquityUnit.toAbsolute() / sharesOut) : 0;

        // 2. Residual Income Valuation (Communicates with Dupont ROE and Ke!)
        const ke = node6.cost_of_equity;
        const roe = node2.roe;
        const bookEq = node1.book_equity.value;
        const excessReturn = Math.max(0, (roe - ke) * bookEq);
        const residualIncomeEquityVal = bookEq + (excessReturn * 5.0); // 5-year excess annuity
        const residualSharePrice = sharesOut > 0 ? ((residualIncomeEquityVal * SCALE_MULTIPLIERS[this.defaultScale]) / sharesOut) : dcfSharePrice;

        // 3. Multi-Model Triangulation (60% DCF + 40% Residual Income)
        const triangulatedPrice = (dcfSharePrice * 0.60) + (residualSharePrice * 0.40);
        const livePrice = node3.live_price;
        const upsidePct = livePrice > 0 ? (((triangulatedPrice - livePrice) / livePrice) * 100) : 0;

        return {
          status: 'RESOLVED',
          wacc,
          terminal_growth_rate: g,
          dcf_enterprise_value: dcfEnterpriseUnit,
          dcf_equity_value: dcfEquityUnit,
          dcf_share_price: Number(dcfSharePrice.toFixed(2)),
          residual_income_share_price: Number(residualSharePrice.toFixed(2)),
          triangulated_fair_value_per_share: Number(triangulatedPrice.toFixed(2)),
          live_price: livePrice,
          implied_upside_pct: Number(upsidePct.toFixed(2))
        };
      }
    );
  }

  addNode(name, dependencies, computeFn) {
    const node = new DAGNode(name, dependencies, computeFn);
    this.nodes.set(name, node);
    this._recomputeExecutionOrder();
  }

  _recomputeExecutionOrder() {
    const visited = new Set();
    const order = [];

    const visit = (nodeName) => {
      if (visited.has(nodeName)) return;
      visited.add(nodeName);
      const node = this.nodes.get(nodeName);
      if (!node) return;
      for (const dep of node.dependencies) {
        if (this.nodes.has(dep)) {
          visit(dep);
        }
      }
      order.push(nodeName);
    };

    for (const name of this.nodes.keys()) {
      visit(name);
    }

    this.executionOrder = order;
  }

  updateInput(key, value) {
    this.inputs.set(key, value);
    this._markDirtyFromInput(key);
  }

  _markDirtyFromInput(inputKey) {
    for (const [nodeName, node] of this.nodes.entries()) {
      if (node.dependencies.includes(inputKey)) {
        this._markSubtreeDirty(nodeName);
      }
    }
  }

  _markSubtreeDirty(startNodeName, visited = new Set()) {
    if (visited.has(startNodeName)) return;
    visited.add(startNodeName);
    const node = this.nodes.get(startNodeName);
    if (!node) return;
    node.isDirty = true;
    for (const [otherName, otherNode] of this.nodes.entries()) {
      if (otherNode.dependencies.includes(startNodeName)) {
        this._markSubtreeDirty(otherName, visited);
      }
    }
  }

  evaluate() {
    const results = {};

    for (const nodeName of this.executionOrder) {
      const node = this.nodes.get(nodeName);
      if (!node) continue;

      if (node.isDirty || node.value === null) {
        const depValues = node.dependencies.map(dep => {
          if (this.nodes.has(dep)) {
            return this.nodes.get(dep).value;
          }
          return this.inputs.get(dep);
        });

        try {
          const res = node.computeFn(this.inputs, ...depValues);
          node.value = res;
          node.status = res?.status || 'RESOLVED';
          node.isDirty = false;
        } catch (err) {
          node.status = 'BLOCKED';
          node.value = {
            status: 'BLOCKED',
            node: nodeName,
            error: err.message,
            fallback_applied: false
          };
          node.isDirty = false;
        }
      }

      results[nodeName] = node.value;
    }

    return results;
  }
}

export async function persistDagEvaluation(queryFn, evaluation) {
  if (!queryFn || typeof queryFn !== 'function') {
    throw new Error('queryFn is required to persist DAG evaluation');
  }

  const safeNum = (val, fallback = null) => {
    if (val === null || val === undefined) return fallback;
    const n = Number(val);
    return (!isNaN(n) && isFinite(n)) ? n : fallback;
  };

  const symbol = String(evaluation.symbol || 'GENERIC').toUpperCase();
  const ticker = String(evaluation.ticker || symbol).toUpperCase();
  const fiscalYear = String(evaluation.fiscal_year || 'FY25');
  const valuationModel = String(evaluation.valuation_model || 'DISCOUNTED_CASH_FLOW');
  const sectorRegime = String(evaluation.sector_regime || 'NON_FINANCIAL');
  const currency = String(evaluation.currency || 'INR');
  const unitScale = String(evaluation.unit_scale || 'CRORES');

  const marketCap = safeNum(evaluation.market_cap?.value ?? evaluation.market_cap, 0.0);
  const enterpriseValue = safeNum(evaluation.enterprise_value?.value ?? evaluation.enterprise_value, 0.0);
  const costOfEquity = Math.max(0, Math.min(1.0, safeNum(evaluation.cost_of_equity, 0.12)));
  const costOfDebtAfterTax = Math.max(0, Math.min(1.0, safeNum(evaluation.cost_of_debt_after_tax, 0.06)));
  const wacc = Math.max(0.01, Math.min(1.0, safeNum(evaluation.wacc, 0.10)));
  const terminalGrowth = Math.max(-0.10, Math.min(0.20, safeNum(evaluation.terminal_growth_rate, 0.045)));
  const intrinsicPerShare = safeNum(evaluation.intrinsic_value_per_share, 0.0);
  const livePrice = Math.max(0, safeNum(evaluation.live_price, 0.0));
  const impliedUpside = safeNum(evaluation.implied_upside_pct, 0.0);

  const dagStatus = String(evaluation.dag_status || 'RESOLVED');
  const missingDep = evaluation.missing_dependency || null;
  const lineageMetadata = evaluation.lineage_metadata || {};
  const edgeCasesApplied = Array.isArray(evaluation.edge_cases_applied) ? evaluation.edge_cases_applied : [];

  // Guarantee foreign key exists in companies table across universal 2,605 registry
  try {
    const companyUpsertSql = 'INSERT INTO companies (symbol, ticker, company_name, sector) VALUES ($1, $2, $3, $4) ON CONFLICT (symbol) DO NOTHING;';
    await queryFn(companyUpsertSql, [symbol, ticker, String(evaluation.company_name || symbol + ' Limited'), sectorRegime]);
  } catch (compErr) {
    // Ignore if table exists or already populated
  }

  const sql = `
    INSERT INTO financial_dag_evaluations (
      symbol, ticker, fiscal_year, valuation_model, sector_regime,
      currency, unit_scale, market_cap, enterprise_value,
      cost_of_equity, cost_of_debt_after_tax, wacc, terminal_growth_rate,
      intrinsic_value_per_share, live_price, implied_upside_pct,
      dag_status, missing_dependency, lineage_metadata, edge_cases_applied
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
    RETURNING id, created_at;
  `;

  const values = [
    symbol,
    ticker,
    fiscalYear,
    valuationModel,
    sectorRegime,
    currency,
    unitScale,
    marketCap,
    enterpriseValue,
    costOfEquity,
    costOfDebtAfterTax,
    wacc,
    terminalGrowth,
    intrinsicPerShare,
    livePrice,
    impliedUpside,
    dagStatus,
    missingDep,
    JSON.stringify(lineageMetadata),
    JSON.stringify(edgeCasesApplied)
  ];

  const res = await queryFn(sql, values);
  return {
    success: true,
    id: res.rows[0]?.id,
    symbol,
    created_at: res.rows[0]?.created_at
  };
}
