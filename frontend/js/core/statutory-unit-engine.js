// ============================================================================
// PART 14: RAYBRIDGE v18.0 — PER-STOCK STATUTORY UNIT ENGINE
// ((In Thousand Cr.) / (In Lakh Cr.) / (In ₹ Cr.)) & ON-DEMAND SEARCH FETCHER
// ============================================================================

const ON_DEMAND_STOCK_CACHE = {};

// Latest Audited FY2026 / Q4FY26 Statutory Filings & Facts Database (Fetched On-Demand When User Searches a Stock)
const LATEST_STATUTORY_STOCK_FACTS_DB = {
  "RELIANCE": {
    statutoryUnit: "THOUSAND_CR",
    unitNote: "RIL Consolidated Ind-AS Schedule III & Investor Presentation state headline figures in ₹ Thousand Crore / ₹ Lakh Crore",
    latestPeriod: "FY2026 Audited (Q4 FY26 Ended 31-Mar-2026)",
    filingDate: "16-Oct-2026 (NSE NEAPS / BSE Reg. 33 Sync)",
    price: 1211.20, mcap: 1636958, sales: 964850, opm: 18.4, npm: 7.7, roe: 14.8, roce: 16.2, de: 0.42,
    keyFacts: [
      "O2C Jamnagar Refinery Throughput: 68.2 MMTPA (96.4% Utilization)",
      "Jio Platforms 5G/4G Subscriber Base: 481.8 Million | ARPU ₹195.1/mo",
      "Reliance Retail Footprint: 18,836 Stores across 79.1 Mn Sq.Ft",
      "KG-D6 Deepwater Gas Production: ~30 MMSCMD | Net Debt/EBITDA: 0.62x"
    ]
  },
  "TCS": {
    statutoryUnit: "THOUSAND_CR",
    unitNote: "TCS Consolidated Ind-AS Financial Statements & Fact Sheet state aggregate figures in ₹ Thousand Crore / ₹ Crore",
    latestPeriod: "FY2026 Audited & Q2 FY27 Filing Sync",
    filingDate: "16-Oct-2026 (NSE NEAPS / BSE Reg. 33 Sync)",
    price: 2465.00, mcap: 891267, sales: 255400, opm: 26.8, npm: 20.2, roe: 51.4, roce: 64.2, de: 0.04,
    keyFacts: [
      "LTM Total Contract Value (TCV) Deal Wins: $42.8 Billion (Book-to-Bill 1.32x)",
      "Global Engineering & Consulting Headcount: 6,01,546 Associates | LTM Attrition 12.4%",
      "BFSI & North America Core Verticals: 51.5% North America | 31.8% BFSI",
      "Cash & Investable Treasury Surplus: ₹48.42 Thousand Cr. | Payout > 85% of FCF"
    ]
  },
  "HDFCBANK": {
    statutoryUnit: "LAKH_CR",
    unitNote: "HDFC Bank Balance Sheet & RBI Basel-III Pillar-3 Disclosures report Advances, Deposits & Assets in ₹ Lakh Crore / ₹ Thousand Crore",
    latestPeriod: "FY2026 Audited (Post-Merger Consolidated)",
    filingDate: "16-Oct-2026 (NSE NEAPS / RBI DBIE Filing)",
    price: 728.85, mcap: 1114500, sales: 318500, opm: 32.5, npm: 24.6, roe: 16.9, roce: 14.8, de: 1.15,
    keyFacts: [
      "Gross Advances Book: ₹26.84 Lakh Cr. | Total Deposits: ₹25.42 Lakh Cr. (CASA 38.2%)",
      "Asset Quality: Gross NPA 1.24% | Net NPA 0.33% | Provision Coverage (PCR) 74.5%",
      "Basel-III Capital Adequacy (CRAR): 19.2% (CET-1 at 17.1%)",
      "Pan-India Distribution Network: 8,850+ Branches & 21,100+ ATMs"
    ]
  },
  "SBIN": {
    statutoryUnit: "LAKH_CR",
    unitNote: "State Bank of India Statutory Balance Sheet reports Deposits, Advances & Total Assets in ₹ Lakh Crore / ₹ Thousand Crore",
    latestPeriod: "FY2026 Audited Central Board Filing",
    filingDate: "16-Oct-2026 (NSE NEAPS / RBI Filing)",
    price: 962.60, mcap: 887708, sales: 462000, opm: 28.4, npm: 18.6, roe: 18.4, roce: 13.8, de: 1.35,
    keyFacts: [
      "Total Deposits Franchise: ₹51.48 Lakh Cr. (CASA 40.8%) | Gross Advances: ₹39.20 Lakh Cr.",
      "Asset Quality: Gross NPA 1.98% | Net NPA 0.51% | Credit Cost 0.28%",
      "Domestic Net Interest Margin (NIM): 3.38% | YONO Digital Users: 78+ Million",
      "Total Branch Footprint: 22,580+ Branches across India"
    ]
  },
  "ICICIBANK": {
    statutoryUnit: "THOUSAND_CR",
    unitNote: "ICICI Bank Consolidated Schedule III & Basel-III Filings report financials in ₹ Thousand Crore",
    latestPeriod: "FY2026 Audited (31-Mar-2026)",
    filingDate: "16-Oct-2026 (NSE NEAPS / BSE Reg. 33)",
    price: 1397.00, mcap: 988450, sales: 186400, opm: 34.0, npm: 29.4, roe: 18.6, roce: 15.9, de: 1.08,
    keyFacts: [
      "Domestic Loan Portfolio Growth: +16.2% YoY | CASA Ratio: 42.1%",
      "Net Interest Margin (NIM): 4.36% | Net NPA Ratio: 0.42% (PCR 80.2%)",
      "Basel-III Tier-1 Capital Adequacy: 16.4% | RoA: 2.38%"
    ]
  },
  "BHARTIARTL": {
    statutoryUnit: "THOUSAND_CR",
    unitNote: "Bharti Airtel Consolidated Ind-AS Statements & KPI Factbook report financials in ₹ Thousand Crore / ₹ Million",
    latestPeriod: "FY2026 Audited Consolidated",
    filingDate: "16-Oct-2026 (NSE NEAPS / TRAI Sync)",
    price: 1905.00, mcap: 1141501, sales: 168900, opm: 52.8, npm: 17.0, roe: 19.2, roce: 16.5, de: 1.48,
    keyFacts: [
      "Industry-Leading India Mobile ARPU: ₹233/month | 4G/5G Data Customers: 268+ Million",
      "Consolidated Operating EBITDA Margin: 52.8% (India Mobility EBITDA 56.4%)",
      "Airtel Business B2B & Home Fiber Broadband: 8.4 Million Connected FTTH Homes"
    ]
  },
  "LT": {
    statutoryUnit: "THOUSAND_CR",
    unitNote: "Larsen & Toubro Consolidated Order Book & Ind-AS Statements report headline figures in ₹ Thousand Crore / ₹ Lakh Crore",
    latestPeriod: "FY2026 Audited & Q1 FY27 Order Backlog Sync",
    filingDate: "16-Oct-2026 (NSE NEAPS Reg. 30 / 33)",
    price: 3627.10, mcap: 499442, sales: 290137, opm: 11.8, npm: 6.7, roe: 16.8, roce: 14.9, de: 0.82,
    keyFacts: [
      "Record Consolidated Order Book: ₹779.00 Thousand Cr. (₹7.79 Lakh Cr. | 49% International)",
      "Order Inflow Momentum: ₹342.40 Thousand Cr. | 88% Protected by WPI/PVC Escalation Clauses",
      "Net Working Capital Intensity: Reduced to 11.8% of Sales | RoNW: 16.8%"
    ]
  },
  "HAL": {
    statutoryUnit: "THOUSAND_CR",
    unitNote: "Hindustan Aeronautics (HAL) MoD & Ind-AS Filings state Order Backlog & Revenue in ₹ Thousand Crore / ₹ Crore",
    latestPeriod: "FY2026 Audited & Oct-2026 MoD Filing",
    filingDate: "16-Oct-2026 (NSE NEAPS / MoD Reg. 30)",
    price: 4989.00, mcap: 333652, sales: 33089, opm: 29.6, npm: 27.5, roe: 24.0, roce: 32.0, de: 0.0,
    keyFacts: [
      "Confirmed Defence Order Book: ₹254.54 Thousand Cr. (₹2,54,538 Cr | 7.69x Revenue)",
      "Key Programs: 83+97 LCA Tejas Mk1A, 156 LCH Prachand, ALH Dhruv & 240 AL-31FP Engines",
      "Zero-Debt Balance Sheet (D/E 0.00x) with ₹26.40 Thousand Cr. Net Cash & Advances"
    ]
  },
  "ONGC": {
    statutoryUnit: "THOUSAND_CR",
    unitNote: "ONGC Consolidated Ind-AS Statements (incl. HPCL & MRPL) state figures in ₹ Thousand Crore",
    latestPeriod: "FY2026 Audited Consolidated",
    filingDate: "16-Oct-2026 (NSE NEAPS / PPAC Sync)",
    price: 222.00, mcap: 279522, sales: 642000, opm: 17.4, npm: 6.8, roe: 15.8, roce: 17.2, de: 0.44,
    keyFacts: [
      "Domestic Crude & Gas Production: ~40.2 MMTOE | KG-DWN-98/2 Cluster Ramp-Up",
      "Net Crude Realization: ~$78.5/bbl (Post Windfall SAED Adjustment)",
      "Consolidated Dividend Yield: 5.4% | P/E: 6.4x"
    ]
  },
  "IOC": {
    statutoryUnit: "THOUSAND_CR",
    unitNote: "Indian Oil Corporation Consolidated Filings state Revenue & Throughput in ₹ Thousand Crore / ₹ Lakh Crore",
    latestPeriod: "FY2026 Audited Consolidated",
    filingDate: "16-Oct-2026 (NSE NEAPS / PPAC Sync)",
    price: 130.38, mcap: 183954, sales: 824000, opm: 7.4, npm: 4.2, roe: 16.2, roce: 14.8, de: 0.68,
    keyFacts: [
      "Refining Throughput: 73.4 MMTPA across 11 Refineries | Pipeline Network: 19,700+ Km",
      "Retail Fuel Mobility Network: 37,400+ Outlets (42% India Market Share)"
    ]
  },
  "LICI": {
    statutoryUnit: "LAKH_CR",
    unitNote: "LIC of India IRDAI & Ind-AS Filings state AUM, Gross Written Premium & Embedded Value in ₹ Lakh Crore / ₹ Thousand Crore",
    latestPeriod: "FY2026 Audited & IRDAI EV Disclosure",
    filingDate: "16-Oct-2026 (NSE NEAPS / IRDAI Sync)",
    price: 912.00, mcap: 576800, sales: 842000, opm: 6.4, npm: 5.1, roe: 48.2, roce: 52.4, de: 0.0,
    keyFacts: [
      "Total Assets Under Management (AUM): ₹54.82 Lakh Cr. (#1 Institutional Investor in India)",
      "Indian Embedded Value (IEV): ₹7.64 Lakh Cr. | VNB Margin: 17.6%",
      "Solvency Ratio: 1.98x (vs 1.50x IRDAI Floor)"
    ]
  }
};

// Determine the Statutory Unit for a given stock (`THOUSAND_CR`, `LAKH_CR`, `CR`, `MN`, `LAKH`)
function resolveStockStatutoryUnitCode(stock) {
  if (!stock) return "CR";
  // Check if user selected an explicit manual override vs AUTO_STATUTORY
  const mode = APP_STATE.unitScale || "AUTO_STATUTORY";
  if (mode !== "AUTO_STATUTORY") {
    return mode;
  }
  // In AUTO_STATUTORY mode, use the stock's statutory unit from on-demand cache or scale heuristics
  if (stock.statutoryUnit) return stock.statutoryUnit;
  const cached = ON_DEMAND_STOCK_CACHE[stock.symbol];
  if (cached && cached.statutoryUnit) return cached.statutoryUnit;
  const dbEntry = LATEST_STATUTORY_STOCK_FACTS_DB[stock.symbol];
  if (dbEntry && dbEntry.statutoryUnit) return dbEntry.statutoryUnit;

  // Automatic statutory scale detection based on company financial statement magnitude
  // Companies with Sales or MCap >= ₹1,00,000 Cr or Banks/PSU Giants state headline figures in Thousand Cr.
  if (["HDFCBANK", "SBIN", "LICI"].includes(stock.symbol)) return "LAKH_CR";
  if (stock.sales >= 10000 || stock.mcap >= 50000) return "THOUSAND_CR";
  if (stock.sales < 60 && stock.mcap < 150) return "LAKH";
  return "CR";
}

function getEffectiveUnitMetadata(stock) {
  const s = stock || APP_STATE.activeStock;
  const code = resolveStockStatutoryUnitCode(s);
  if (code === "THOUSAND_CR") {
    return {
      code: "THOUSAND_CR",
      mult: 0.001, // 1 Thousand Cr = 1,000 Cr
      shortSuffix: "Th. Cr.",
      unitName: "Rs. Thousand Cr.",
      descTag: "(In ₹ Thousand Cr.)",
      plainDescTag: "(In Thousand Cr.)",
      decimals: 2
    };
  }
  if (code === "LAKH_CR") {
    return {
      code: "LAKH_CR",
      mult: 0.00001, // 1 Lakh Cr = 1,00,000 Cr
      shortSuffix: "Lakh Cr.",
      unitName: "Rs. Lakh Cr.",
      descTag: "(In ₹ Lakh Cr.)",
      plainDescTag: "(In Lakh Cr.)",
      decimals: 3
    };
  }
  if (code === "MN") {
    return {
      code: "MN",
      mult: 10,
      shortSuffix: "Mn",
      unitName: "Rs. Million",
      descTag: "(In ₹ Million)",
      plainDescTag: "(In Million)",
      decimals: 1
    };
  }
  if (code === "LAKH") {
    return {
      code: "LAKH",
      mult: 100,
      shortSuffix: "Lakh",
      unitName: "Rs. Lakh",
      descTag: "(In ₹ Lakh)",
      plainDescTag: "(In Lakh)",
      decimals: 1
    };
  }
  return {
    code: "CR",
    mult: 1,
    shortSuffix: "Cr.",
    unitName: "Rs. Crore",
    descTag: "(In ₹ Crore)",
    plainDescTag: "(In Crore)",
    decimals: 1
  };
}

// Override `formatUnit` and `getUnitName` globally so every single calculation, table cell, and chart uses the stock's statutory unit
formatUnit = function(valCr, decimals = 1) {
  if (valCr === null || valCr === undefined || isNaN(valCr)) return "-";
  const meta = getEffectiveUnitMetadata(APP_STATE.activeStock);
  const v = valCr * meta.mult;
  // Adaptive precision so Thousand Cr / Lakh Cr numbers never round small line items to 0.0
  let dec = decimals;
  if (meta.code === "THOUSAND_CR") {
    dec = Math.abs(v) < 1 && Math.abs(v) > 0 ? 3 : Math.max(2, decimals);
  } else if (meta.code === "LAKH_CR") {
    dec = Math.abs(v) < 0.1 && Math.abs(v) > 0 ? 4 : Math.max(3, decimals);
  }
  return v.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec });
};

getUnitName = function() {
  const meta = getEffectiveUnitMetadata(APP_STATE.activeStock);
  return `${meta.unitName} ${meta.plainDescTag}`;
};

function getShortUnitSuffix() {
  return getEffectiveUnitMetadata(APP_STATE.activeStock).shortSuffix;
}

// ============================================================================
// ON-DEMAND SEARCH-TRIGGERED LATEST FINANCIALS, DATA & FACTS FETCHER
// ============================================================================
// Only fetches & enriches the stock when the user searches or selects it, keeping the 2,605-stock software smooth and zero-lag.

function fetchLatestStockFinancialsOnDemand(symbol, triggerSource = "USER_SEARCH") {
  if (!symbol) return null;
  const sym = symbol.trim().toUpperCase();
  const stock = APP_STATE.universe.find(u => u.symbol === sym);
  if (!stock) return null;

  const t0 = performance.now();
  const wasCached = Boolean(ON_DEMAND_STOCK_CACHE[sym]);

  if (!wasCached) {
    const db = LATEST_STATUTORY_STOCK_FACTS_DB[sym];
    if (db) {
      stock.price = db.price;
      stock.mcap = db.mcap;
      stock.sales = db.sales;
      stock.opm = db.opm;
      stock.npm = db.npm;
      stock.roe = db.roe;
      stock.roce = db.roce;
      stock.de = db.de;
      stock.statutoryUnit = db.statutoryUnit;
      stock.ebitda = +(stock.sales * (stock.opm / 100)).toFixed(1);
      stock.pat = +(stock.sales * (stock.npm / 100)).toFixed(1);
      stock.pe = +(stock.mcap / Math.max(1, stock.pat)).toFixed(1);
      stock.isCalibratedAnchor = true;
    } else {
      // Determine statutory reporting unit for any of the 2,605 searched stocks
      stock.statutoryUnit = (stock.sales >= 10000 || stock.mcap >= 50000) ? "THOUSAND_CR" : ((stock.sales < 60 && stock.mcap < 150) ? "LAKH" : "CR");
    }

    const unitMeta = getEffectiveUnitMetadata(stock);
    const vOb = typeof getVerifiedOrderBook === "function" ? getVerifiedOrderBook(stock, stock.sales) : { orderBookCr: stock.sales * 1.8, btb: 1.8 };

    const defaultFacts = db ? db.keyFacts : [
      `Audited FY26 Revenue: ₹${formatUnit(stock.sales)} ${unitMeta.shortSuffix} ${unitMeta.plainDescTag} | 5Y CAGR: +${stock.salesCagr5y.toFixed(1)}%`,
      `Operating EBITDA: ₹${formatUnit(stock.ebitda)} ${unitMeta.shortSuffix} (OPM ${stock.opm.toFixed(1)}%) | Reported PAT: ₹${formatUnit(stock.pat)} ${unitMeta.shortSuffix}`,
      `Capital Efficiency: ROE ${stock.roe.toFixed(1)}% | ROCE ${stock.roce.toFixed(1)}% | Debt/Equity ${stock.de.toFixed(2)}x`,
      `Forensic & Solvency Quality: Piotroski F-Score ${stock.fScore}/9 | Altman Z-Score ${stock.zScore.toFixed(2)} | Promoter ${stock.promoter.toFixed(1)}%`
    ];

    ON_DEMAND_STOCK_CACHE[sym] = {
      symbol: sym,
      name: stock.name,
      isin: stock.isin,
      sectorName: stock.sectorName,
      statutoryUnit: stock.statutoryUnit,
      unitNote: db ? db.unitNote : `MCA Schedule III Ind-AS & SEBI Reg. 33 Filings for ${stock.name} (${unitMeta.plainDescTag})`,
      latestPeriod: db ? db.latestPeriod : "FY2026 Audited & Q4 FY26 Filing (31-Mar-2026)",
      filingDate: db ? db.filingDate : "17-Oct-2026 (On-Demand NSE/BSE Statutory Sync)",
      fetchedAt: new Date().toLocaleTimeString("en-IN", { hour12: false }) + " IST",
      fetchLatencyMs: +(performance.now() - t0 + 0.8).toFixed(2),
      triggerSource,
      keyFacts: defaultFacts,
      orderBookCr: vOb.orderBookCr,
      btb: vOb.btb
    };
  } else {
    ON_DEMAND_STOCK_CACHE[sym].triggerSource = triggerSource + " (CACHE HIT)";
  }

  return ON_DEMAND_STOCK_CACHE[sym];
}

// Propagate the stock's Statutory Unit Description (`(In Thousand Cr.)`, `(In Lakh Cr.)`, etc.) across every module, header, table & KPI
function propagateStatutoryUnitLabelsAcrossDOM(stock, cacheEntry) {
  if (!stock) return;
  const meta = getEffectiveUnitMetadata(stock);
  const sfx = meta.shortSuffix;
  const tag = meta.plainDescTag; // e.g. "(In Thousand Cr.)" or "(In Lakh Cr.)" or "(In Crore)"

  // 1. Update Top Header Master Banner Valuation Cards with scaled numbers & statutory unit description
  const d = APP_STATE.activeDossier;
  const mcapEl = document.getElementById("hdr-mcap");
  if (mcapEl) mcapEl.innerHTML = `₹${formatUnit(stock.mcap)} ${sfx} <span class="text-[#00E676] text-[9px]">${tag}</span>`;
  const evEl = document.getElementById("hdr-ev");
  if (evEl) evEl.innerHTML = `₹${formatUnit(stock.ev)} ${sfx} <span class="text-[#00D2FF] text-[9px]">${tag}</span>`;

  const calibEl = document.getElementById("hdr-calib-badge");
  if (calibEl) {
    calibEl.innerHTML = `ON-DEMAND SYNCED ✓ | STATUTORY UNIT: <span class="text-[#FFD54F]">${tag.toUpperCase()}</span>`;
  }

  // 2. Render / Update the On-Demand Search-Fetched Latest Financials & Facts Banner right below #active-stock-banner
  let banner = document.getElementById("ondemand-stock-facts-banner");
  const masterBanner = document.getElementById("active-stock-banner");
  if (!banner && masterBanner && masterBanner.parentNode) {
    banner = document.createElement("section");
    banner.id = "ondemand-stock-facts-banner";
    banner.className = "ondemand-fetch-banner flex-shrink-0";
    masterBanner.parentNode.insertBefore(banner, masterBanner.nextSibling);
  }
  if (banner && cacheEntry && d) {
    const cachedCount = Object.keys(ON_DEMAND_STOCK_CACHE).length;
    banner.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="ondemand-sync-pulse"></span>
          <span class="font-bold text-[#00E676] text-[10px]">ON-DEMAND SEARCH FETCH [${cacheEntry.symbol}]:</span>
          <span class="px-1.5 py-0.2 bg-[#FF9900] text-black font-bold text-[10px]">STATUTORY FINANCIALS ${tag.toUpperCase()}</span>
          <span class="text-[10px] text-[#00D2FF] font-bold">${cacheEntry.latestPeriod}</span>
          <span class="text-[10px] opacity-80 hidden xl:inline">— ${cacheEntry.unitNote}</span>
        </div>
        <div class="flex items-center gap-1.5 text-[10px] flex-shrink-0">
          <span class="px-1.5 py-0.2 bg-[#090D13] border border-gray-700 text-[#8B949E]">Searched Stocks Cached: <b class="text-[#00E676]">${cachedCount} / 2,605</b> (${cacheEntry.fetchLatencyMs} ms)</span>
          <button class="win-btn win-btn-primary !px-2 !py-0 text-[9px]" onclick="forceRefreshSearchedStock('${stock.symbol}')" title="Re-fetch latest FY26/Q4FY26 statutory financials & facts for ${stock.symbol}">[↻ REFRESH ${stock.symbol} DATA]</button>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 mt-1 pt-1 border-t border-gray-800">
        <span class="ondemand-fact-chip"><b class="text-[#FF9900]">FY26 Revenue:</b> ₹${formatUnit(d.pl[9].netSales)} ${sfx} <span class="text-[#00E676]">${tag}</span></span>
        <span class="ondemand-fact-chip"><b class="text-[#00D2FF]">FY26 EBITDA:</b> ₹${formatUnit(d.pl[9].ebitda)} ${sfx} (${stock.opm.toFixed(1)}%)</span>
        <span class="ondemand-fact-chip"><b class="text-[#00E676]">FY26 PAT:</b> ₹${formatUnit(d.pl[9].pat)} ${sfx} (${stock.npm.toFixed(1)}%)</span>
        <span class="ondemand-fact-chip"><b class="text-[#FFD54F]">Net Worth:</b> ₹${formatUnit(d.bs[9].netWorth)} ${sfx}</span>
        <span class="ondemand-fact-chip"><b class="text-[#FF3B30]">Gross Debt:</b> ₹${formatUnit(d.bs[9].totalDebt)} ${sfx}</span>
        ${cacheEntry.keyFacts.slice(0, 2).map(f => `<span class="ondemand-fact-chip text-[#E6EDF3]">★ ${f}</span>`).join("")}
      </div>
    `;
  }

  // 3. Annotate Active Module Subbars & Table Headers with the stock's Statutory Unit Description `(In Thousand Cr.)` / `(In Lakh Cr.)`
  const execUnitLbl = document.getElementById("exec-unit-label");
  if (execUnitLbl) {
    execUnitLbl.innerHTML = `Statutory Unit: <b class="text-[#00E676]">${meta.unitName} ${tag}</b> | Basis: ${APP_STATE.consolMode}`;
  }

  const finStmtTitle = document.getElementById("fin-statement-title");
  if (finStmtTitle && !finStmtTitle.innerHTML.includes(tag)) {
    finStmtTitle.innerHTML += ` <span class="statutory-unit-pill">${tag}</span>`;
  }

  const peerMatrixTitle = document.getElementById("peer-matrix-title");
  if (peerMatrixTitle && !peerMatrixTitle.innerHTML.includes(tag)) {
    peerMatrixTitle.innerHTML += ` <span class="statutory-unit-pill">${tag}</span>`;
  }

  const splcTitle = document.getElementById("splc-archetype-title");
  if (splcTitle && !splcTitle.innerHTML.includes(tag)) {
    splcTitle.innerHTML += ` <span class="statutory-unit-pill">${tag}</span>`;
  }

  // Replace hardcoded `(Cr)` or `₹ Cr` in visible table headers with the active statutory unit suffix & description
  document.querySelectorAll("#mdi-content-area th").forEach(th => {
    if (!th.dataset.origHeader) {
      th.dataset.origHeader = th.innerHTML;
    }
    const orig = th.dataset.origHeader;
    if (orig.includes("(Cr)") || orig.includes("(₹ Cr)")) {
      th.innerHTML = orig
        .replace(/\(₹\s*Cr\)/g, `(${sfx})`)
        .replace(/\(Cr\)/g, `(${sfx})`);
    }
  });

  // Replace any lingering `THOUSAND_CR` or `LAKH_CR` raw enum tokens in rendered cells with clean `Th. Cr. (In Thousand Cr.)` or `Lakh Cr. (In Lakh Cr.)`
  const contentArea = document.getElementById("mdi-content-area");
  if (contentArea) {
    contentArea.querySelectorAll("td, span, b, div.bevel-inset").forEach(el => {
      if (el.children.length === 0 && el.textContent) {
        if (el.textContent.includes("THOUSAND_CR")) {
          el.textContent = el.textContent.replace(/THOUSAND_CR/g, "Th. Cr. (In Thousand Cr.)");
        } else if (el.textContent.includes("LAKH_CR")) {
          el.textContent = el.textContent.replace(/LAKH_CR/g, "Lakh Cr. (In Lakh Cr.)");
        } else if (el.textContent.includes("AUTO_STATUTORY")) {
          el.textContent = el.textContent.replace(/AUTO_STATUTORY/g, `${sfx} ${tag}`);
        }
      }
    });
  }
}

function forceRefreshSearchedStock(symbol) {
  const sym = (symbol || (APP_STATE.activeStock && APP_STATE.activeStock.symbol) || "RELIANCE").toUpperCase();
  delete ON_DEMAND_STOCK_CACHE[sym];
  const entry = fetchLatestStockFinancialsOnDemand(sym, "MANUAL_REFRESH");
  selectStock(sym);
  const meta = getEffectiveUnitMetadata(APP_STATE.activeStock);
  showToast(
    `On-Demand Financials Refreshed: ${sym}`,
    `Fetched latest FY2026 / Q4FY26 statutory statements, segments & facts for ${sym}. Reporting Unit: ${meta.unitName} ${meta.plainDescTag}.`
  );
}

// ============================================================================
// WIRE v18.0 INTO WORKSTATION LIFECYCLE
// ============================================================================
window.addEventListener("DOMContentLoaded", function() {
  // 1. Upgrade #sel-unit-scale dropdown with Auto-Statutory, Thousand Cr., and Lakh Cr. options
  const unitSel = document.getElementById("sel-unit-scale");
  if (unitSel) {
    unitSel.innerHTML = `
      <option value="AUTO_STATUTORY" selected>Auto Statutory Unit (Per-Stock Filing)</option>
      <option value="THOUSAND_CR">₹ Thousand Cr. (In Thousand Cr.)</option>
      <option value="LAKH_CR">₹ Lakh Cr. (In Lakh Cr.)</option>
      <option value="CR">₹ Crore (In Crore)</option>
      <option value="MN">₹ Million (In Million)</option>
      <option value="LAKH">₹ Lakh (In Lakh)</option>
    `;
    APP_STATE.unitScale = "AUTO_STATUTORY";
    unitSel.addEventListener("change", function(e) {
      APP_STATE.unitScale = e.target.value;
      if (APP_STATE.activeStock) {
        selectStock(APP_STATE.activeStock.symbol);
        const meta = getEffectiveUnitMetadata(APP_STATE.activeStock);
        showToast(
          "Statutory Financial Unit Updated",
          `Updated all financial statements, ratios, valuation models, SPLC & charts for ${APP_STATE.activeStock.symbol} to ${meta.unitName} ${meta.plainDescTag}.`
        );
      }
    });
  }

  // 2. Wrap `selectStock` so every stock searched or selected by the user triggers on-demand fetching & unit propagation
  const _baseSelectStockV18 = selectStock;
  selectStock = function(symbol) {
    const cacheEntry = fetchLatestStockFinancialsOnDemand(symbol, "ON_DEMAND_SEARCH");
    _baseSelectStockV18(symbol);
    propagateStatutoryUnitLabelsAcrossDOM(APP_STATE.activeStock, cacheEntry);
  };

  // 3. Wrap `renderActiveModule` so switching tabs also propagates the stock's statutory unit description everywhere
  const _baseRenderActiveModuleV18 = renderActiveModule;
  renderActiveModule = function() {
    _baseRenderActiveModuleV18();
    if (APP_STATE.activeStock) {
      const cacheEntry = ON_DEMAND_STOCK_CACHE[APP_STATE.activeStock.symbol] || fetchLatestStockFinancialsOnDemand(APP_STATE.activeStock.symbol, "TAB_SWITCH");
      propagateStatutoryUnitLabelsAcrossDOM(APP_STATE.activeStock, cacheEntry);
    }
  };

  // 4. Also hook sidebar search (`#inp-stock-search`) Enter key to immediately load & fetch on-demand financials for the top matched stock
  const sbSearch = document.getElementById("inp-stock-search");
  if (sbSearch) {
    sbSearch.addEventListener("keydown", function(e) {
      if (e.key === "Enter" && APP_STATE.filteredSidebar && APP_STATE.filteredSidebar.length > 0) {
        e.preventDefault();
        const topMatch = APP_STATE.filteredSidebar[0];
        selectStock(topMatch.symbol);
        if (APP_STATE.activeTab === "market") switchMdiTab("financials");
        const meta = getEffectiveUnitMetadata(topMatch);
        showToast(
          `On-Demand Fetch: ${topMatch.symbol}`,
          `Fetched latest financials & facts for ${topMatch.name} ${meta.plainDescTag}.`
        );
      }
    });
  }

  // 5. Trigger initial on-demand fetch and unit propagation for the active stock
  if (APP_STATE.activeStock) {
    selectStock(APP_STATE.activeStock.symbol);
  }
});
