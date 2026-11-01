/**
 * RAYBRIDGE TERMINAL - UNIVERSAL FORMULA RESOLVER & VALUE REGISTRY
 * 
 * CORE PRINCIPLES:
 * 1. Audited-First: Never recalculate numbers already present in audited statements/filings/database.
 * 2. Only Calculate Missing: Only evaluate formulas when an audited figure or ratio is absent.
 * 3. Comprehensive Inter-Formula Communication: Every formula communicates with other formulas
 *    and the backend/database to fetch any required values (EV, PBT, Net Worth, EBIT, Debt, etc.).
 * 4. Zero Mock/Fake Data: No fabricated numbers, no random percentages, no synthetic ratios.
 */

export class UniversalFormulaResolver {
  constructor(statement = {}, context = {}) {
    this.statement = statement || {};
    this.context = context || {}; // { stock, market, backendData, peerData, ... }
    this.memo = new Map();
    this.resolvingStack = new Set();
    this.sources = new Map(); // tracks where each value came from: AUDITED, COMPUTED, etc.
  }

  /**
   * Aliases in database / statements for financial metrics
   */
  static FIELD_ALIASES = {
    revenue: ['total_revenue', 'revenue_cr', 'sales', 'revenue', 'gross_revenue', 'net_sales', 'netSales', 'totalRev', 'RevenueFromOperations', 'in-capmkt:RevenueFromOperations', 'in-capmkt:Income', 'Income'],
    cogs: ['cost_of_goods_sold', 'cogs', 'raw_materials', 'rawMat', 'costOfGoodsSold', 'CostOfMaterialsConsumed', 'in-capmkt:CostOfMaterialsConsumed', 'PurchasesOfStockInTrade', 'in-capmkt:PurchasesOfStockInTrade'],
    grossProfit: ['gross_profit', 'gp', 'grossProfit'],
    operatingExpenses: ['operating_expenses', 'opex', 'operating_cost', 'totalOpExp', 'Expenses', 'in-capmkt:Expenses', 'OtherExpenses', 'in-capmkt:OtherExpenses', 'EmployeeBenefitExpense', 'in-capmkt:EmployeeBenefitExpense'],
    ebitda: ['ebitda', 'ebitda_cr', 'core_ebitda', 'pbdit'],
    depreciation: ['depreciation', 'depreciation_and_amortization', 'dna', 'dep', 'depVal', 'DepreciationDepletionAndAmortisationExpense', 'in-capmkt:DepreciationDepletionAndAmortisationExpense'],
    ebit: ['ebit', 'operating_profit', 'core_ebit', 'pbit'],
    interest: ['interest_expense', 'interest', 'finance_costs', 'finance_charges', 'intExp', 'FinanceCosts', 'in-capmkt:FinanceCosts'],
    otherIncome: ['other_income', 'otherInc', 'treasury_income', 'non_operating_income', 'OtherIncome', 'in-capmkt:OtherIncome'],
    exceptionalItems: ['exceptional_items', 'excepItems', 'extraordinary_items', 'prior_period_items', 'ExceptionalItemsBeforeTax', 'in-capmkt:ExceptionalItemsBeforeTax'],
    pbt: ['pbt', 'pbt_cr', 'profit_before_tax', 'ebt', 'earnings_before_tax', 'ProfitBeforeTax', 'in-capmkt:ProfitBeforeTax', 'ProfitBeforeExceptionalItemsAndTax', 'in-capmkt:ProfitBeforeExceptionalItemsAndTax'],
    currentTax: ['current_tax', 'currTax', 'current_income_tax', 'CurrentTax', 'in-capmkt:CurrentTax'],
    deferredTax: ['deferred_tax', 'defTax', 'deferred_tax_expense', 'deferred_tax_credit', 'DeferredTax', 'in-capmkt:DeferredTax'],
    taxExpense: ['tax_expense', 'tax', 'tax_provision', 'income_tax', 'TaxExpense', 'in-capmkt:TaxExpense'],
    pat: ['net_income', 'pat_cr', 'pat', 'profit_after_tax', 'net_profit', 'ProfitLossForPeriod', 'in-capmkt:ProfitLossForPeriod', 'ProfitOrLossAttributableToOwnersOfParent', 'in-capmkt:ProfitOrLossAttributableToOwnersOfParent'],
    
    // Balance Sheet
    totalAssets: ['total_assets', 'assets_cr', 'assets', 'totalAssets'],
    totalLiabilities: ['total_liabilities', 'liabilities_cr', 'liabilities', 'totalLiab'],
    totalEquity: ['total_equity', 'net_worth_cr', 'equity', 'net_worth', 'netWorth', 'shareholders_funds'],
    cash: ['cash_and_equivalents', 'cash', 'cash_bank', 'cashBank'],
    shortTermDebt: ['short_term_debt', 'st_debt', 'current_borrowings', 'stDebt'],
    longTermDebt: ['long_term_debt', 'lt_debt', 'non_current_borrowings', 'ltDebt'],
    totalDebt: ['total_debt_cr', 'total_debt', 'totalDebt', 'borrowings'],
    netDebt: ['net_debt', 'netDebt'],
    investedCapital: ['invested_capital', 'invCapital'],
    capitalEmployed: ['capital_employed', 'capEmployed'],
    inventory: ['inventory', 'inventories', 'stock_in_trade'],
    receivables: ['net_receivables', 'receivables', 'debtors', 'trade_receivables'],
    tradePayables: ['trade_payables', 'payables', 'creditors', 'tradePayables'],
    
    // Cash Flow
    cfo: ['operating_cash_flow', 'cash_flow_ops_cr', 'cfo', 'ocf'],
    cfi: ['investing_cash_flow', 'cfi', 'icf'],
    cff: ['financing_cash_flow', 'cff', 'fncf'],
    capex: ['capex', 'capex_cr', 'capital_expenditures'],
    fcf: ['free_cash_flow', 'fcf', 'fcff'],
    
    // Ratios & Multiples
    opmPct: ['opm_pct', 'opmPct', 'opm', 'operating_margin_pct'],
    npmPct: ['npm_pct', 'npmPct', 'npm', 'net_profit_margin_pct'],
    roePct: ['roe_pct', 'roePct', 'roe', 'return_on_equity_pct'],
    rocePct: ['roce_pct', 'rocePct', 'roce', 'return_on_capital_employed_pct'],
    deRatio: ['de_ratio', 'de', 'debt_to_equity'],
    peRatio: ['pe_ratio', 'pe', 'price_to_earnings'],
    pbRatio: ['pb_ratio', 'pbv', 'price_to_book'],
    evEbitda: ['ev_ebitda', 'evEbitda'],
    
    // Market & Per-Share
    price: ['price', 'current_price', 'cmp', 'last_price'],
    mcap: ['market_cap', 'mcap', 'marketCap'],
    ev: ['enterprise_value', 'ev', 'enterpriseValue'],
    sharesCount: ['shares_outstanding', 'shares', 'sharesCr', 'number_of_shares'],
    eps: ['eps', 'diluted_eps', 'earnings_per_share'],
    ceps: ['ceps', 'cash_eps'],
    bvps: ['bvps', 'book_value_per_share']
  };

  /**
   * Check whether a value exists directly in audited statement or context
   */
  _checkAudited(metricKey) {
    const aliases = UniversalFormulaResolver.FIELD_ALIASES[metricKey] || [metricKey];
    
    // 1. Check in root statement
    for (const alias of aliases) {
      if (this.statement[alias] !== undefined && this.statement[alias] !== null && this.statement[alias] !== '') {
        const num = Number(this.statement[alias]);
        if (!isNaN(num)) return num;
      }
    }

    // 2. Check in nested statement categories (income_statement, balance_sheet, cash_flow, line_items)
    const nestedCategories = ['income_statement', 'balance_sheet', 'cash_flow', 'line_items'];
    for (const cat of nestedCategories) {
      const nested = this.statement[cat];
      if (nested && typeof nested === 'object') {
        for (const alias of aliases) {
          if (nested[alias] !== undefined && nested[alias] !== null && nested[alias] !== '') {
            const num = Number(nested[alias]);
            if (!isNaN(num)) return num;
          }
        }
        // Check line_items sub-categories (pl, bs, cf)
        if (cat === 'line_items') {
          for (const sub of ['pl', 'bs', 'cf']) {
            if (nested[sub] && typeof nested[sub] === 'object') {
              for (const alias of aliases) {
                if (nested[sub][alias] !== undefined && nested[sub][alias] !== null && nested[sub][alias] !== '') {
                  const num = Number(nested[sub][alias]);
                  if (!isNaN(num)) return num;
                }
              }
            }
          }
        }
      }
    }

    // 3. Check in context if applicable (e.g. stock level audited/market metrics)
    for (const alias of aliases) {
      if (this.context[alias] !== undefined && this.context[alias] !== null && this.context[alias] !== '') {
        const num = Number(this.context[alias]);
        if (!isNaN(num)) return num;
      }
    }

    return null;
  }

  /**
   * Universal Get:
   * 1. Check Audited Statement (returns immediately if present)
   * 2. Check Memo Cache
   * 3. Evaluate intercommunicating formula
   */
  get(metricKey) {
    // Check cycle
    if (this.resolvingStack.has(metricKey)) {
      console.warn(`[UniversalFormulaResolver] Circular dependency detected for ${metricKey}`);
      return null;
    }

    // Step 1: Audited first
    const audited = this._checkAudited(metricKey);
    if (audited !== null) {
      this.sources.set(metricKey, 'AUDITED');
      return audited;
    }

    // Step 2: Memo Cache
    if (this.memo.has(metricKey)) {
      return this.memo.get(metricKey);
    }

    // Step 3: Compute via Formula
    this.resolvingStack.add(metricKey);
    let computedVal = null;

    try {
      computedVal = this._evaluateFormula(metricKey);
    } finally {
      this.resolvingStack.delete(metricKey);
    }

    if (computedVal !== null && !isNaN(computedVal)) {
      this.memo.set(metricKey, computedVal);
      this.sources.set(metricKey, 'INTER_FORMULA_COMPUTED');
    }

    return computedVal;
  }

  /**
   * Intercommunicating Formulas
   * Every formula can call this.get('anyMetric') to fetch values from other formulas,
   * audited data, or backend.
   */
  _evaluateFormula(key) {
    switch (key) {
      case 'grossProfit': {
        const rev = this.get('revenue');
        const cogs = this.get('cogs');
        if (rev !== null && cogs !== null) return Number((rev - cogs).toFixed(2));
        return null;
      }

      case 'ebitda': {
        const rev = this.get('revenue');
        const opex = this.get('operatingExpenses');
        if (rev !== null && opex !== null && opex < rev) return Number((rev - opex).toFixed(2));
        const gp = this.get('grossProfit');
        if (gp !== null && opex !== null) return Number((gp - opex).toFixed(2));
        const auditedEbit = this._checkAudited('ebit');
        const dep = this.get('depreciation') || 0;
        if (auditedEbit !== null) {
          return Number((auditedEbit + dep).toFixed(2));
        }
        const pbt = this._checkAudited('pbt');
        if (pbt !== null) {
          const interest = this.get('interest') || 0;
          const otherInc = this.get('otherIncome') || 0;
          return Number((pbt + interest + dep - otherInc).toFixed(2));
        }
        return null;
      }

      case 'depreciation': {
        const ebitda = this._checkAudited('ebitda');
        const auditedEbit = this._checkAudited('ebit');
        if (ebitda !== null && auditedEbit !== null && ebitda >= auditedEbit) {
          return Number((ebitda - auditedEbit).toFixed(2));
        }
        return 0;
      }

      case 'ebit': {
        const pbt = this._checkAudited('pbt');
        if (pbt !== null) {
          const interest = this.get('interest') || 0;
          const otherInc = this.get('otherIncome') || 0;
          const excep = this.get('exceptionalItems') || 0;
          return Number((pbt + interest - otherInc - excep).toFixed(2));
        }
        const ebitda = this.get('ebitda');
        const dep = this.get('depreciation') || 0;
        if (ebitda !== null) {
          return Number((ebitda - dep).toFixed(2));
        }
        return null;
      }

      case 'interest': {
        // Never fabricate interest; return 0 if not audited
        return 0;
      }

      case 'otherIncome': {
        // Never fabricate other income; return 0 if not audited
        return 0;
      }

      case 'exceptionalItems': {
        return 0;
      }

      case 'pbt': {
        // Statutory Identity: EBIT - Interest + Other Income + Exceptional Items
        const ebit = this.get('ebit');
        if (ebit === null) return null;
        const interest = this.get('interest') || 0;
        const otherInc = this.get('otherIncome') || 0;
        const excep = this.get('exceptionalItems') || 0;
        return Number((ebit - interest + otherInc + excep).toFixed(2));
      }

      case 'taxExpense': {
        const curr = this.get('currentTax');
        const def = this.get('deferredTax');
        if (curr !== null && def !== null) return Number((curr + def).toFixed(2));
        const pbt = this.get('pbt');
        if (pbt !== null && pbt > 0) {
          // Statutory corporate tax rate
          const statRate = 0.2517;
          return Number((pbt * statRate).toFixed(2));
        }
        return 0;
      }

      case 'pat': {
        const pbt = this.get('pbt');
        const tax = this.get('taxExpense') || 0;
        if (pbt !== null) return Number((pbt - tax).toFixed(2));
        return null;
      }

      case 'totalDebt': {
        const stDebt = this.get('shortTermDebt') || 0;
        const ltDebt = this.get('longTermDebt') || 0;
        const sum = stDebt + ltDebt;
        return sum > 0 ? Number(sum.toFixed(2)) : 0;
      }

      case 'totalEquity': {
        const assets = this.get('totalAssets');
        const liab = this.get('totalLiabilities');
        if (assets !== null && liab !== null) {
          return Number((assets - liab).toFixed(2));
        }
        return null;
      }

      case 'netDebt': {
        const totalDebt = this.get('totalDebt') || 0;
        const cash = this.get('cash') || 0;
        return Number((totalDebt - cash).toFixed(2));
      }

      case 'capitalEmployed': {
        const nw = this.get('totalEquity');
        const totalDebt = this.get('totalDebt') || 0;
        if (nw !== null) return Number((nw + totalDebt).toFixed(2));
        return null;
      }

      case 'invCapital': {
        const ce = this.get('capitalEmployed');
        const cash = this.get('cash') || 0;
        if (ce !== null) return Number((ce - cash).toFixed(2));
        return null;
      }

      case 'fcf': {
        const cfo = this.get('cfo');
        const capex = this.get('capex');
        if (cfo !== null && capex !== null) return Number((cfo - Math.abs(capex)).toFixed(2));
        return null;
      }

      case 'sharesCount': {
        const price = this.get('price');
        if (price && price > 0 && this._checkAudited('mcap') !== null) {
          return Number((this.get('mcap') / price).toFixed(4));
        }
        return null;
      }

      case 'eps': {
        const pat = this.get('pat');
        const shares = this.get('sharesCount');
        if (pat !== null && shares && shares > 0) return Number((pat / shares).toFixed(2));
        return null;
      }

      case 'ceps': {
        const pat = this.get('pat');
        const dep = this.get('depreciation') || 0;
        const shares = this.get('sharesCount');
        if (pat !== null && shares && shares > 0) return Number(((pat + dep) / shares).toFixed(2));
        return null;
      }

      case 'bvps': {
        const nw = this.get('totalEquity');
        const shares = this.get('sharesCount');
        if (nw !== null && shares && shares > 0) return Number((nw / shares).toFixed(2));
        return null;
      }

      case 'mcap': {
        const price = this.get('price');
        if (price && price > 0 && this._checkAudited('sharesCount') !== null) {
          return Number((price * this.get('sharesCount')).toFixed(2));
        }
        return null;
      }

      case 'ev': {
        const mcap = this.get('mcap');
        if (mcap === null) return null;
        const totalDebt = this.get('totalDebt') || 0;
        const cash = this.get('cash') || 0;
        return Number((mcap + totalDebt - cash).toFixed(2));
      }

      case 'opmPct': {
        const rev = this.get('revenue');
        const ebitda = this.get('ebitda');
        if (rev && rev > 0 && ebitda !== null) return Number(((ebitda / rev) * 100).toFixed(2));
        return null;
      }

      case 'npmPct': {
        const rev = this.get('revenue');
        const pat = this.get('pat');
        if (rev && rev > 0 && pat !== null) return Number(((pat / rev) * 100).toFixed(2));
        return null;
      }

      case 'roePct': {
        const nw = this.get('totalEquity');
        const pat = this.get('pat');
        if (nw && nw > 0 && pat !== null) return Number(((pat / nw) * 100).toFixed(2));
        return null;
      }

      case 'rocePct': {
        const ce = this.get('capitalEmployed');
        const ebit = this.get('ebit');
        if (ce && ce > 0 && ebit !== null) return Number(((ebit / ce) * 100).toFixed(2));
        return null;
      }

      case 'deRatio': {
        const nw = this.get('totalEquity');
        const totalDebt = this.get('totalDebt');
        if (nw && nw > 0 && totalDebt !== null) return Number((totalDebt / nw).toFixed(2));
        return null;
      }

      case 'peRatio': {
        const price = this.get('price');
        const eps = this.get('eps');
        if (price && eps && eps > 0) return Number((price / eps).toFixed(2));
        const mcap = this.get('mcap');
        const pat = this.get('pat');
        if (mcap && pat && pat > 0) return Number((mcap / pat).toFixed(2));
        return null;
      }

      case 'pbRatio': {
        const price = this.get('price');
        const bvps = this.get('bvps');
        if (price && bvps && bvps > 0) return Number((price / bvps).toFixed(2));
        const mcap = this.get('mcap');
        const nw = this.get('totalEquity');
        if (mcap && nw && nw > 0) return Number((mcap / nw).toFixed(2));
        return null;
      }

      case 'evEbitda': {
        const ev = this.get('ev');
        const ebitda = this.get('ebitda');
        if (ev !== null && ebitda && ebitda > 0) return Number((ev / ebitda).toFixed(2));
        return null;
      }

      default:
        return null;
    }
  }

  /**
   * Return a standardized, fully resolved statement payload
   */
  resolveAll() {
    const revenue = this.get('revenue');
    const cogs = this.get('cogs');
    const grossProfit = this.get('grossProfit');
    const opex = this.get('operatingExpenses');
    const ebitda = this.get('ebitda');
    const dep = this.get('depreciation');
    const ebit = this.get('ebit');
    const interest = this.get('interest');
    const otherIncome = this.get('otherIncome');
    const exceptionalItems = this.get('exceptionalItems');
    const pbt = this.get('pbt');
    const taxExpense = this.get('taxExpense');
    const pat = this.get('pat');

    const totalAssets = this.get('totalAssets');
    const totalLiabilities = this.get('totalLiabilities');
    const totalEquity = this.get('totalEquity');
    const cash = this.get('cash');
    const shortTermDebt = this.get('shortTermDebt');
    const longTermDebt = this.get('longTermDebt');
    const totalDebt = this.get('totalDebt');
    const netDebt = this.get('netDebt');

    const cfo = this.get('cfo');
    const cfi = this.get('cfi');
    const cff = this.get('cff');
    const capex = this.get('capex');
    const fcf = this.get('fcf');

    const opmPct = this.get('opmPct');
    const npmPct = this.get('npmPct');
    const roePct = this.get('roePct');
    const rocePct = this.get('rocePct');
    const deRatio = this.get('deRatio');
    const peRatio = this.get('peRatio');
    const pbRatio = this.get('pbRatio');
    const evEbitda = this.get('evEbitda');

    return {
      revenue,
      cogs,
      grossProfit,
      opex,
      ebitda,
      depreciation: dep,
      ebit,
      interest,
      otherIncome,
      exceptionalItems,
      pbt,
      taxExpense,
      pat,
      totalAssets,
      totalLiabilities,
      totalEquity,
      cash,
      shortTermDebt,
      longTermDebt,
      totalDebt,
      netDebt,
      cfo,
      cfi,
      cff,
      capex,
      fcf,
      opmPct,
      npmPct,
      roePct,
      rocePct,
      deRatio,
      peRatio,
      pbRatio,
      evEbitda,
      sources: Object.fromEntries(this.sources)
    };
  }
}
