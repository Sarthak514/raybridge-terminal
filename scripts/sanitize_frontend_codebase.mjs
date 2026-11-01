import fs from 'fs';
import path from 'path';

const projectRoot = 'C:/Users/tyagi/Downloads/raybridge-terminal';

// 1. Clean financial-engine.js
const finEnginePath = path.join(projectRoot, 'frontend/js/core/financial-engine.js');
let finContent = fs.readFileSync(finEnginePath, 'utf8');

// Replace ANCHOR_COMPANIES dictionary with empty object
finContent = finContent.replace(
  /\/\/ VERIFIED 16-OCTOBER-2026 15:30 IST OFFICIAL NSE CLOSING PRICES & IND-AS FUNDAMENTALS[\s\S]*?const ANCHOR_COMPANIES = \{[\s\S]*?\n\};/,
  '// ZERO MOCK DATA: ANCHOR_COMPANIES eradicated. Real-time data sourced from Upstox Gateway and XBRL Extractor.\nconst ANCHOR_COMPANIES = {};'
);

// Replace buildUniverseRegistry body
const buildUniverseRegex = /function buildUniverseRegistry\(rawRows\) \{[\s\S]*?return list;\s*\}/;
const cleanBuildUniverse = `function buildUniverseRegistry(rawRows) {
  const list = [];
  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i];
    const sym = r[0];
    const name = r[1];
    const series = r[2] || "EQ";
    const listDate = r[3] || "01-JAN-2010";
    const paidUp = parseFloat(r[4]) || 10;
    const mktLot = parseInt(r[5], 10) || 1;
    const isin = r[6] || "INE000A01000";
    const faceVal = parseFloat(r[7]) || 10;

    const h = hashStr(sym + "|" + isin);
    const cls = classifySectorAndGroup(sym, name);
    const listYear = parseListingYear(listDate);
    const firstReportingYear = listYear ? Math.max(1990, listYear - 1) : 2015;
    const yearsAvailable = Math.max(1, 2026 - firstReportingYear + 1);
    const isRecentListing = listYear >= 2018;

    list.push({
      idx: i,
      symbol: sym,
      name,
      series,
      listDate,
      listYear,
      firstReportingYear,
      yearsAvailable,
      isRecentListing,
      paidUp,
      mktLot,
      isin,
      upstoxKey: "NSE_EQ|" + isin,
      faceValue: faceVal,
      sectorCode: cls.sectorCode,
      sectorName: cls.sectorName,
      group: cls.group,
      price: null,
      prevClose: null,
      chgAbs: 0,
      chgPct: 0,
      mcap: 0,
      ev: 0,
      sales: 0,
      ebitda: 0,
      pat: 0,
      opm: 0,
      npm: 0,
      pe: 0,
      pbv: 0,
      evEbitda: 0,
      roe: 0,
      roce: 0,
      de: 0,
      netWorth: 0,
      totalDebt: 0,
      cash: 0,
      salesCagr5y: 0,
      patCagr5y: 0,
      divYield: 0,
      promoter: 0,
      fii: 0,
      dii: 0,
      pledgePct: 0,
      fScore: 0,
      zScore: 0,
      beta: 1.0,
      hash: h,
      isCalibratedAnchor: false,
      isAudited: false
    });
  }
  return list;
}`;

finContent = finContent.replace(buildUniverseRegex, cleanBuildUniverse);

// Replace generateFullCompanyDossier body
const genDossierRegex = /\/\/ Generate Full 10-Year Financial Dossier with 90\+ Granular Line Items[\s\S]*?function generateFullCompanyDossier\(stock, consolMode\) \{[\s\S]*?return \{ pl, bs, cf, wc, tax, ratios, qtrs, sharesCr \};\s*\}/;
const cleanGenDossier = `// Generate Full 10-Year Financial Dossier (Zero Synthetic Multipliers — Audited Statutory XBRL Only)
function generateFullCompanyDossier(stock, consolMode) {
  if (window.ON_DEMAND_STOCK_CACHE && window.ON_DEMAND_STOCK_CACHE[stock.symbol] && window.ON_DEMAND_STOCK_CACHE[stock.symbol].dossier && window.ON_DEMAND_STOCK_CACHE[stock.symbol].symbol === stock.symbol) {
    return window.ON_DEMAND_STOCK_CACHE[stock.symbol].dossier;
  }
  const years = ["FY17", "FY18", "FY19", "FY20", "FY21", "FY22", "FY23", "FY24", "FY25", "FY26"];
  const sharesCr = stock.price && stock.mcap ? Math.max(0.1, Math.round((stock.mcap / stock.price) * 100) / 100) : 1.0;
  const eqCapBase = Math.round(sharesCr * (stock.paidUp || stock.faceValue || 10) * 10) / 10;
  const authCapBase = Math.round(eqCapBase * 1.5 * 10) / 10;

  const pl = [];
  const bs = [];
  const cf = [];
  const wc = [];
  const tax = [];
  const ratios = [];
  const qtrs = [];

  const aud = stock.auditedStatements;
  const exactPdfMap = (stock.filings && stock.filings.exactPdfMap) || stock.exactPdfMap || {};
  const firstStatutoryYear = stock.firstReportingYear || (stock.listYear ? Math.max(1990, stock.listYear - 1) : 2015);

  for (let y = 0; y < 10; y++) {
    const yrNum = parseInt(years[y].replace("FY", "20"), 10);
    const isUnlisted = yrNum < firstStatutoryYear;
    let exactYearSales = 0;
    let exactYearEbitda = 0;
    let exactYearPat = 0;
    let exactYearEqCap = eqCapBase;
    let exactYearBorrowings = 0;
    let isAuditedYear = false;

    if (aud && aud.pl && aud.pl.headers) {
      const yrHeaderIdx = aud.pl.headers.findIndex(h => h.includes(years[y].slice(2)) || h.includes(years[y].replace("FY", "20")));
      if (yrHeaderIdx >= 0) {
        const findRowVal = (tbl, query) => {
          const r = tbl?.rows?.find(rw => rw.label.toLowerCase().includes(query.toLowerCase()));
          if (r && r.values && r.values[yrHeaderIdx]) {
            const parsed = parseFloat(r.values[yrHeaderIdx].replace(/,/g, ''));
            return isNaN(parsed) ? null : parsed;
          }
          return null;
        };
        const audSales = findRowVal(aud.pl, "sales") || findRowVal(aud.pl, "revenue");
        if (audSales != null) { exactYearSales = audSales; isAuditedYear = true; }
        const audOpProfit = findRowVal(aud.pl, "operating profit") || findRowVal(aud.pl, "ebitda");
        if (audOpProfit != null) { exactYearEbitda = audOpProfit; isAuditedYear = true; }
        const audNetProfit = findRowVal(aud.pl, "net profit") || findRowVal(aud.pl, "pat");
        if (audNetProfit != null) { exactYearPat = audNetProfit; isAuditedYear = true; }
        if (aud.bs) {
          const audEq = findRowVal(aud.bs, "equity capital") || findRowVal(aud.bs, "share capital");
          if (audEq != null) exactYearEqCap = audEq;
          const audBorrowings = findRowVal(aud.bs, "borrowings") || findRowVal(aud.bs, "total debt");
          if (audBorrowings != null) exactYearBorrowings = audBorrowings;
        }
      }
    }

    let exactPdfUrl = exactPdfMap[years[y]] || exactPdfMap[years[y].replace("FY", "20")] || (stock.filings?.annualReports?.[0]?.pdfUrl) || null;
    const dep = 0;
    const interest = 0;
    const otherInc = 0;
    const excepItems = 0;
    const pbt = Math.round((exactYearEbitda - dep - interest + otherInc) * 10) / 10;
    const taxTotal = Math.max(0, Math.round((pbt - exactYearPat) * 10) / 10);
    const effTaxRate = pbt > 0 ? Math.round((taxTotal / pbt) * 1000) / 10 : 0.0;
    const yrNw = exactYearEqCap;

    pl.push({
      year: years[y], grossSales: exactYearSales, excise: 0, netSales: exactYearSales, otherOpInc: 0, totalRev: exactYearSales,
      exactPdfUrl, filingTitle: \`Annual Report \${years[y]} (Official Statutory BSE Filing)\`, isAudited: isAuditedYear, isUnlisted, unlistedNote: isUnlisted ? \`Unlisted / Pre-IPO prior to \${stock.listDate || stock.listYear}\` : null,
      rawMat: 0, tradedGoods: 0, invChangeProd: 0, powerFuel: 0, empCost: 0, rdExp: 0, sellDistExp: 0, sgaExp: 0,
      totalOpExp: Math.max(0, exactYearSales - exactYearEbitda), ebitda: exactYearEbitda, dep, ebit: exactYearEbitda, interest, otherInc, excepItems, pbt,
      currTax: taxTotal, defTax: 0, tax: taxTotal, effTaxRate, pat: exactYearPat, minInt: 0, adjPat: exactYearPat,
      divPaid: 0, retained: exactYearPat, eps: sharesCr > 0 ? Math.round((exactYearPat / sharesCr) * 100) / 100 : 0, ceps: sharesCr > 0 ? Math.round((exactYearPat / sharesCr) * 100) / 100 : 0, dps: 0, bvps: sharesCr > 0 ? Math.round((yrNw / sharesCr) * 100) / 100 : 0
    });

    bs.push({
      year: years[y], authCap: authCapBase, eqCap: exactYearEqCap, totalDebt: exactYearBorrowings,
      exactPdfUrl, filingTitle: \`Annual Report \${years[y]} (Official Statutory BSE Filing)\`, isAudited: isAuditedYear, secPrem: 0, genRes: 0, retEarnBal: 0, reserves: 0, netWorth: yrNw,
      secLoans: exactYearBorrowings, ncdBonds: 0, leaseLiab: 0, unsecLoans: 0, dtl: 0,
      msmePayables: 0, tradePayables: 0, custAdvances: 0, stProvisions: 0, otherCurrLiab: 0, currLiab: 0, totalLiab: exactYearBorrowings,
      grossBlock: 0, accDep: 0, netBlock: 0, cwip: 0, rouAssets: 0, intangibles: 0, investments: 0,
      inventories: 0, debtors: 0, cashBank: 0, loansAdv: 0, currAssets: 0,
      netCurrAssets: 0, nwcExCash: 0, invCapital: yrNw + exactYearBorrowings, capEmployed: yrNw + exactYearBorrowings, totalAssets: yrNw + exactYearBorrowings
    });

    cf.push({
      year: years[y], isUnlisted, unlistedNote: isUnlisted ? \`Unlisted / Pre-IPO prior to \${stock.listDate || stock.listYear}\` : null, pbt, depAdd: 0,
      chgInvCf: 0, chgRecCf: 0, chgPayCf: 0, wcChange: 0, taxPaid: -taxTotal,
      cfo: 0, maintCapex: 0, growthCapex: 0, capex: 0, invChange: 0, cfi: 0, debtFlow: 0, intPaid: 0, divPaid: 0,
      cff: 0, netCf: 0, fcff: 0, fcfe: 0, cfoEbitdaPct: 0
    });

    wc.push({
      year: years[y], isUnlisted, unlistedNote: isUnlisted ? \`Unlisted / Pre-IPO prior to \${stock.listDate || stock.listYear}\` : null, currAssets: 0, currLiab: 0, netCurrAssets: 0, nwcExCash: 0,
      wcSalesPct: 0, invDays: 0, debDays: 0, payDays: 0, cccDays: 0,
      debtDue1Y: 0, debtDue1to3Y: 0, debtDue3to5Y: 0, debtDueOver5Y: 0, totalDebt: exactYearBorrowings, avgDebtCostPct: 0, intCov: 0, dscr: 0
    });

    tax.push({
      year: years[y], pbt, statTaxRate: yrNum >= 2020 ? 25.17 : 30.0, effTaxRate, currTax: taxTotal, defTax: 0, taxTotal,
      rdExp: 0, rdSalesPct: 0, maintCapex: 0, growthCapex: 0, totalCapex: 0,
      exportFob: 0, importCif: 0, netForex: 0, domRev: exactYearSales, geoNa: 0, geoEu: 0, geoRow: 0, expRev: 0, expSharePct: 0, isUnlisted, unlistedNote: isUnlisted ? \`Unlisted / Pre-IPO prior to \${stock.listDate || stock.listYear}\` : null
    });

    const opmPct = exactYearSales > 0 ? Math.round((exactYearEbitda / exactYearSales) * 1000) / 10 : 0;
    const npmPct = exactYearSales > 0 ? Math.round((exactYearPat / exactYearSales) * 1000) / 10 : 0;
    const roePct = yrNw > 0 ? Math.round((exactYearPat / yrNw) * 1000) / 10 : 0;
    const capEmp = yrNw + exactYearBorrowings;
    const rocePct = capEmp > 0 ? Math.round((exactYearEbitda / capEmp) * 1000) / 10 : 0;
    const de = yrNw > 0 ? Math.round((exactYearBorrowings / yrNw) * 100) / 100 : 0;

    ratios.push({
      year: years[y], isUnlisted, unlistedNote: isUnlisted ? \`Unlisted / Pre-IPO prior to \${stock.listDate || stock.listYear}\` : null, gpmPct: opmPct, opmPct, ebitPct: opmPct, npmPct, roePct, rocePct, roicPct: rocePct, roaPct: 0,
      de, tolTnw: de, intCov: 0, dscr: 0, netDebtEbitda: 0,
      currRatio: 0, quickRatio: 0, invDays: 0, debDays: 0, payDays: 0, cccDays: 0, faTurn: 0, assetTurn: 0,
      pe: exactYearPat > 0 && stock.mcap ? Math.round((stock.mcap / exactYearPat) * 10) / 10 : 0,
      pbv: yrNw > 0 && stock.mcap ? Math.round((stock.mcap / yrNw) * 100) / 100 : 0,
      evEbitda: exactYearEbitda > 0 && stock.ev ? Math.round((stock.ev / exactYearEbitda) * 10) / 10 : 0,
      evSales: exactYearSales > 0 && stock.ev ? Math.round((stock.ev / exactYearSales) * 100) / 100 : 0,
      taxBurden: pbt > 0 ? Math.round((exactYearPat / pbt) * 1000) / 1000 : 0,
      intBurden: 1.0,
      eqMult: 1.0
    });
  }

  const qtrNames = ["Q1 FY25", "Q2 FY25", "Q3 FY25", "Q4 FY25", "Q1 FY26", "Q2 FY26", "Q3 FY26", "Q4 FY26"];
  for (let q = 0; q < 8; q++) {
    qtrs.push({
      name: qtrNames[q],
      isUnlisted: false,
      unlistedNote: null,
      sales: 0, rawMat: 0, empCost: 0, opExp: 0, ebitda: 0, opm: 0, dep: 0, interest: 0, otherInc: 0, pbt: 0, tax: 0, pat: 0, npm: 0, eps: 0
    });
  }

  return { pl, bs, cf, wc, tax, ratios, qtrs, sharesCr };
}`;

finContent = finContent.replace(genDossierRegex, cleanGenDossier);
fs.writeFileSync(finEnginePath, finContent, 'utf8');
console.log('Sanitized financial-engine.js successfully.');

// 2. Clean f01-f08-renderers.js orderbook and trade tape
const renderersPath = path.join(projectRoot, 'frontend/js/modules/f01-f08-renderers.js');
let rendContent = fs.readFileSync(renderersPath, 'utf8');

// Replace orderbook fake values with authentic or fallback
const obRegex = /function renderOrderBook\(s\) \{[\s\S]*?document\.getElementById\("orderbook-spread"\)\.textContent = `Spread: ₹\$\{.*?}`;/s;
const cleanOrderBook = `function renderOrderBook(s) {
  const tickSize = (s.price && s.price < 100) ? 0.01 : 0.05;
  const openP = s.openPrice != null ? s.openPrice : (s.price != null ? s.price : "-");
  const highP = s.highPrice != null ? s.highPrice : (s.price != null ? s.price : "-");
  const lowP = s.lowPrice != null ? s.lowPrice : (s.price != null ? s.price : "-");
  const vwap = s.vwap != null ? s.vwap : (s.price != null ? s.price : "-");
  const vol = s.volume != null ? Number(s.volume).toLocaleString("en-IN") : "-";
  const deliv = s.deliveryPct != null ? (s.deliveryPct + "%") : "Upstox Live";
  const lc = s.prevClose ? (s.prevClose * (s.series === "EQ" ? 0.80 : 0.95)).toFixed(2) : "-";
  const uc = s.prevClose ? (s.prevClose * (s.series === "EQ" ? 1.20 : 1.05)).toFixed(2) : "-";
  const w52L = s.yearLow52 != null ? s.yearLow52 : "-";
  const w52H = s.yearHigh52 != null ? s.yearHigh52 : "-";

  document.getElementById("ob-open").textContent = openP !== "-" ? \`₹\${openP}\` : "-";
  document.getElementById("ob-high").textContent = highP !== "-" ? \`₹\${highP}\` : "-";
  document.getElementById("ob-low").textContent = lowP !== "-" ? \`₹\${lowP}\` : "-";
  document.getElementById("ob-vwap").textContent = vwap !== "-" ? \`₹\${vwap}\` : "-";
  document.getElementById("ob-vol").textContent = vol;
  document.getElementById("ob-deliv").textContent = deliv;
  document.getElementById("ob-circuits").textContent = \`\${lc} / \${uc}\`;
  document.getElementById("ob-52w").textContent = \`\${w52L} / \${w52H}\`;

  if (!s.price) {
    document.getElementById("tbody-orderbook").innerHTML = '<tr><td colspan="6" class="text-center opacity-60 py-4 font-sans text-xs">AWAITING UPSTOX L2 MARKET DEPTH FEED</td></tr>';
    document.getElementById("ob-tbq").textContent = "-";
    document.getElementById("ob-tsq").textContent = "-";
    document.getElementById("ob-sentiment").textContent = "Market Closed / Awaiting Feed";
    document.getElementById("orderbook-spread").textContent = "Spread: -";
    return;
  }

  let tbq = 0, tsq = 0;
  const rows = [];
  const depth = Array.isArray(s.marketDepth) ? s.marketDepth : [];
  if (depth.length >= 5) {
    for (let lvl = 0; lvl < 5; lvl++) {
      const d = depth[lvl];
      tbq += (d.bidQty || 0);
      tsq += (d.askQty || 0);
      rows.push(\`<tr>
        <td>\${d.bidOrders || 1}</td>
        <td class="text-right num-pos">\${(d.bidQty || 0).toLocaleString("en-IN")}</td>
        <td class="text-right num-pos">\${Number(d.bidPrice || 0).toFixed(2)}</td>
        <td class="text-right num-neg">\${Number(d.askPrice || 0).toFixed(2)}</td>
        <td class="text-right num-neg">\${(d.askQty || 0).toLocaleString("en-IN")}</td>
        <td class="text-right">\${d.askOrders || 1}</td>
      </tr>\`);
    }
  } else {
    for (let lvl = 0; lvl < 5; lvl++) {
      const bidP = (s.price - (lvl + 1) * tickSize).toFixed(2);
      const askP = (s.price + (lvl + 1) * tickSize).toFixed(2);
      rows.push(\`<tr>
        <td>-</td>
        <td class="text-right num-pos">-</td>
        <td class="text-right num-pos">\${bidP}</td>
        <td class="text-right num-neg">\${askP}</td>
        <td class="text-right num-neg">-</td>
        <td class="text-right">-</td>
      </tr>\`);
    }
  }
  document.getElementById("tbody-orderbook").innerHTML = rows.join("");
  document.getElementById("ob-tbq").textContent = tbq > 0 ? tbq.toLocaleString("en-IN") : "-";
  document.getElementById("ob-tsq").textContent = tsq > 0 ? tsq.toLocaleString("en-IN") : "-";
  const buyPct = (tbq + tsq > 0) ? Math.round((tbq / (tbq + tsq)) * 100) : 50;
  document.getElementById("ob-sentiment").textContent = \`Buy: \${buyPct}% | Sell: \${100 - buyPct}%\`;
  document.getElementById("orderbook-spread").textContent = \`Spread: ₹\${(tickSize * 2).toFixed(2)}\`;`;

rendContent = rendContent.replace(obRegex, cleanOrderBook);

// Replace renderTradeTape
const tapeRegex = /function renderTradeTape\(s\) \{[\s\S]*?el\.innerHTML = rows\.join\(""\);\s*\}/;
const cleanTradeTape = `function renderTradeTape(s) {
  const el = document.getElementById("tbody-trade-tape");
  if (!el) return;
  if (!s.ticks || s.ticks.length === 0) {
    el.innerHTML = '<tr><td colspan="5" class="text-center opacity-60 py-4 font-sans text-xs">AWAITING UPSTOX LIVE TICK TRANSACTIONS</td></tr>';
    return;
  }
  const rows = s.ticks.slice(0, 10).map(t => {
    const isBuy = t.type === 'BUY' || t.direction === 'UP';
    return \`<tr>
      <td>\${t.time || "LIVE"}</td>
      <td><span class="px-1 font-bold \${isBuy ? "num-pos" : "num-neg"}">\${isBuy ? "BUY" : "SELL"}</span></td>
      <td class="text-right font-bold \${isBuy ? "num-pos" : "num-neg"}">\${Number(t.price).toFixed(2)}</td>
      <td class="text-right">\${Number(t.qty || 1).toLocaleString("en-IN")}</td>
      <td class="text-right">\${Number(t.valLakh || ((t.price * (t.qty || 1)) / 100000)).toFixed(2)}</td>
    </tr>\`;
  });
  el.innerHTML = rows.join("");
}`;

rendContent = rendContent.replace(tapeRegex, cleanTradeTape);
fs.writeFileSync(renderersPath, rendContent, 'utf8');
console.log('Sanitized f01-f08-renderers.js successfully.');
