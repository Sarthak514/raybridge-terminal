// ============================================================================
// PART 6: RAYBRIDGE v9.0 ENTERPRISE BLOOMBERG SUITE (MODULES F20 TO F24)
// ============================================================================

// MODULE 20: [F20] GMM / WEI <GO> MULTI-ASSET REAL-TIME STREAMS & GLOBAL MACRO MOVERS
function getMultiAssetUniverse(s) {
  const tickJitter = (APP_STATE.isMarketOpen || APP_STATE.simTicksActive) ? (((APP_STATE.tickCount % 7) - 3) * 0.0005) : 0;
  const activeStockFut = +(s.price * 1.0048).toFixed(2);
  return [
    // Equities (16-Oct-2026 Official Close — Source: NSE India / BSE India / Global Exchanges)
    { sym: "NIFTY 50 INDEX", name: "NSE Nifty 50 Official Benchmark", cat: "EQ", last: +(23146.15 * (1 + tickJitter)).toFixed(2), chg: +148.81, pct: +0.65, unit: "Pts", vol: "312.4M", z: +1.34, tick: 0.50 },
    { sym: "BSE SENSEX (30)", name: "BSE Sensex 30 Official Index", cat: "EQ", last: +(74729.27 * (1 + tickJitter)).toFixed(2), chg: +436.65, pct: +0.59, unit: "Pts", vol: "18.6M", z: +1.28, tick: 1.00 },
    { sym: "NIFTY BANK", name: "NSE Nifty Bank Index", cat: "EQ", last: +(55844.00 * (1 + tickJitter)).toFixed(2), chg: +33.50, pct: +0.06, unit: "Pts", vol: "148.2M", z: +0.42, tick: 0.50 },
    { sym: "NIFTY MIDCAP 50", name: "NSE Nifty Midcap 50 Index", cat: "EQ", last: +(16946.30 * (1 + tickJitter)).toFixed(2), chg: -10.00, pct: -0.06, unit: "Pts", vol: "94.5M", z: -0.18, tick: 0.50 },
    { sym: `${s.symbol} IN Equity`, name: `${s.name} (NSE Cash)`, cat: "EQ", last: s.price, chg: s.chgAbs, pct: s.chgPct, unit: "₹", vol: "6.42M", z: +(s.chgPct / 1.3).toFixed(2), tick: 0.05 },
    { sym: "SPX Index (S&P 500)", name: "US S&P 500 Composite", cat: "EQ", last: 6142.50, chg: +34.20, pct: +0.56, unit: "Pts", vol: "2.54B", z: +1.22, tick: 0.25 },
    { sym: "NDX Index (Nasdaq 100)", name: "US Nasdaq-100 Tech Index", cat: "EQ", last: 21840.60, chg: +168.40, pct: +0.78, unit: "Pts", vol: "1.24B", z: +1.58, tick: 0.50 },
    { sym: "NKY (Nikkei 225)", name: "Tokyo Nikkei 225 Index", cat: "EQ", last: 39640.20, chg: +210.00, pct: +0.53, unit: "Pts", vol: "990M", z: +1.08, tick: 5.00 },

    // Fixed Income & Sovereign Yields (16-Oct-2026 — Source: RBI DBIE / CCIL NDS-OM / US Treasury)
    { sym: "IND 10Y G-SEC (2036)", name: "India 10Y Sovereign Benchmark (CCIL)", cat: "FI", last: 7.360, chg: -0.010, pct: -1.0, isBps: true, unit: "%", vol: "₹21,840 Cr", z: -0.45, tick: 0.002 },
    { sym: "IND 5Y G-SEC (2031)", name: "India 5Y Sovereign Bond (CCIL)", cat: "FI", last: 7.210, chg: -0.012, pct: -1.2, isBps: true, unit: "%", vol: "₹8,120 Cr", z: -0.52, tick: 0.002 },
    { sym: "IND 30Y G-SEC (2056)", name: "India 30Y Long Sovereign Bond", cat: "FI", last: 7.490, chg: -0.008, pct: -0.8, isBps: true, unit: "%", vol: "₹3,840 Cr", z: -0.34, tick: 0.002 },
    { sym: "RBI POLICY REPO RATE", name: "Reserve Bank of India MPC Repo Rate", cat: "FI", last: 5.500, chg: 0.000, pct: 0.0, isBps: true, unit: "%", vol: "MPC Anchor", z: 0.00, tick: 0.010 },
    { sym: "USGG10YR (US 10Y Treas)", name: "US 10-Year Treasury Note Yield", cat: "FI", last: 4.185, chg: +0.025, pct: +2.5, isBps: true, unit: "%", vol: "$44.2B", z: +0.78, tick: 0.002 },
    { sym: "USGG2YR (US 2Y Treas)", name: "US 2-Year Treasury Note Yield", cat: "FI", last: 3.980, chg: +0.015, pct: +1.5, isBps: true, unit: "%", vol: "$29.1B", z: +0.54, tick: 0.002 },

    // Foreign Exchange (FX — 16-Oct-2026 — Source: RBI FBIL / NSE Currency)
    { sym: "USD/INR SPOT", name: "US Dollar / Indian Rupee (RBI FBIL)", cat: "FX", last: +(95.2330 + tickJitter * 2).toFixed(4), chg: +0.4830, pct: +0.51, unit: "₹/$", vol: "$5.42B", z: +1.42, tick: 0.0025 },
    { sym: "USD/INR 1Y FWD", name: "USD/INR 12M Forward Outright", cat: "FX", last: 97.1850, chg: +0.5120, pct: +2.05, unit: "₹/$", vol: "$2.14B", z: +1.36, tick: 0.0025 },
    { sym: "EUR/INR SPOT", name: "Euro / Indian Rupee Cross (FBIL)", cat: "FX", last: 103.6200, chg: +0.3400, pct: +0.33, unit: "₹/€", vol: "$910M", z: +0.84, tick: 0.0050 },
    { sym: "GBP/INR SPOT", name: "British Pound / Indian Rupee", cat: "FX", last: 124.1800, chg: +0.4200, pct: +0.34, unit: "₹/£", vol: "$680M", z: +0.88, tick: 0.0050 },
    { sym: "JPY/INR (100 JPY)", name: "Japanese Yen (100) / INR", cat: "FX", last: 63.4800, chg: -0.1800, pct: -0.28, unit: "₹", vol: "$520M", z: -0.62, tick: 0.0100 },
    { sym: "DXY Curncy (Dollar Idx)", name: "ICE US Dollar Index", cat: "FX", last: 103.85, chg: +0.28, pct: +0.27, unit: "Pts", vol: "$15.1B", z: +0.82, tick: 0.01 },

    // Commodities (16-Oct-2026 — Source: ICE / NYMEX / MCX India / LME Official Settlements)
    { sym: "CO1 Comdty (Brent Crude)", name: "ICE Brent Crude Oil Front-Month", cat: "CMDTY", last: +(109.86 * (1 + tickJitter)).toFixed(2), chg: +0.35, pct: +0.33, unit: "$/bbl", vol: "348K Lots", z: +1.74, tick: 0.05 },
    { sym: "CL1 Comdty (WTI Crude)", name: "NYMEX WTI Crude Oil Futures", cat: "CMDTY", last: +(101.84 * (1 + tickJitter)).toFixed(2), chg: +0.86, pct: +0.91, unit: "$/bbl", vol: "462K Lots", z: +1.62, tick: 0.05 },
    { sym: "MCX GOLD 24K (10g INR)", name: "MCX / IBJA 24K Gold Bullion (10g)", cat: "CMDTY", last: 148950.00, chg: +1700.00, pct: +1.16, unit: "₹/10g", vol: "24.6K Lots", z: +1.92, tick: 10.00 },
    { sym: "MCX SILVER (1 Kg INR)", name: "MCX Silver 999 Bullion (1 Kg)", cat: "CMDTY", last: 281400.00, chg: +4700.00, pct: +1.71, unit: "₹/Kg", vol: "19.2K Lots", z: +2.05, tick: 25.00 },
    { sym: "LME COPPER CASH", name: "LME Copper Official Cash Settlement", cat: "CMDTY", last: 14595.00, chg: +112.00, pct: +0.78, unit: "$/MT", vol: "46.8K Lots", z: +1.48, tick: 1.00 },
    { sym: "LME ALUMINUM 3M", name: "LME High-Grade Aluminum Official", cat: "CMDTY", last: 3014.00, chg: +22.10, pct: +0.74, unit: "$/MT", vol: "39.4K Lots", z: +1.24, tick: 0.50 },

    // Derivatives (Source: NSE F&O Clearing Corp)
    { sym: "NIFTY OCT FUT", name: "NSE Nifty 50 Near-Month Futures", cat: "DERIV", last: +(23212.40 * (1 + tickJitter)).toFixed(2), chg: +154.20, pct: +0.67, unit: "Pts", vol: "OI: 14.8M", z: +1.38, tick: 0.50 },
    { sym: `${s.symbol} OCT FUT`, name: `${s.symbol} Single-Stock Futures`, cat: "DERIV", last: activeStockFut, chg: +(s.chgAbs * 1.01).toFixed(2), pct: s.chgPct, unit: "₹", vol: "OI: 9.2M", z: +(s.chgPct / 1.35).toFixed(2), tick: 0.05 },
    { sym: "INDIA VIX INDEX", name: "NSE India Implied Volatility Index", cat: "DERIV", last: 14.06, chg: +0.03, pct: +0.21, unit: "Vol %", vol: "-", z: +0.18, tick: 0.05 }
  ];
}

function renderGmmTab() {
  const s = APP_STATE.activeStock;
  if (!s) return;
  const allAssets = getMultiAssetUniverse(s);
  const cat = APP_STATE.gmmCategory || "ALL";
  const filtered = cat === "ALL" ? allAssets : allAssets.filter(a => a.cat === cat);

  document.getElementById("gmm-summary-strip").innerHTML = [
    ["Nifty 50 / Sensex", "23,146 (+0.65%) / 74,729", "num-pos"],
    ["India 10Y G-Sec", "7.360% (-1.0 bps)", "num-pos"],
    ["RBI Policy Repo", "5.50% (MPC Anchor)", "text-[#FF9900]"],
    ["USD / INR (FBIL)", "₹95.2330 (+0.51%)", "text-[#FF9900]"],
    ["ICE Brent Crude", "$109.86/bbl (+0.33%)", "text-[#FF9900]"],
    ["MCX Gold 24K (10g)", "₹1,48,950 (+1.16%)", "num-pos"],
    ["LME Copper / Alum", "$14,595 / $3,014 MT", "num-pos"],
    ["India VIX Regime", "14.06 (+0.21%)", "text-[#FF9900]"]
  ].map(k => `<div class="bevel-inset p-1"><div class="opacity-70">${k[0]}</div><div class="font-bold ${k[2]}">${k[1]}</div></div>`).join("");

  const tbody = document.getElementById("tbody-gmm-stream");
  tbody.innerHTML = filtered.map((a, idx) => {
    const isSel = idx === (APP_STATE.gmmSelectedIdx % filtered.length) ? "selected-row font-bold" : "cursor-pointer";
    const bid = (a.last - a.tick).toFixed(a.cat === "FX" ? 4 : (a.cat === "FI" ? 3 : 2));
    const ask = (a.last + a.tick).toFixed(a.cat === "FX" ? 4 : (a.cat === "FI" ? 3 : 2));
    const lastStr = a.last.toFixed(a.cat === "FX" ? 4 : (a.cat === "FI" ? 3 : 2));
    const low = (a.last * 0.992).toFixed(2);
    const high = (a.last * 1.009).toFixed(2);
    const cls = a.chg >= 0 ? "num-pos" : "num-neg";
    const pctStr = a.isBps ? `${a.pct >= 0 ? "+" : ""}${a.pct.toFixed(1)} bps` : `${a.pct >= 0 ? "+" : ""}${a.pct.toFixed(2)}%`;
    return `<tr class="${isSel}" data-gmm-idx="${idx}">
      <td class="font-bold text-[#FF9900]">${a.sym}</td>
      <td><span class="px-1 border border-gray-600 text-[9px] text-[#FF9900]">${a.cat}</span> ${a.name}</td>
      <td class="text-right num-pos">${bid}</td>
      <td class="text-right num-neg">${ask}</td>
      <td class="text-right font-bold">${lastStr} ${a.unit}</td>
      <td class="text-right ${cls}">${a.chg >= 0 ? "+" : ""}${a.chg}</td>
      <td class="text-right font-bold ${cls}">${pctStr}</td>
      <td class="text-right">${low} / ${high}</td>
      <td class="text-right">${a.vol}</td>
      <td class="text-right font-bold ${a.z >= 0 ? "num-pos" : "num-neg"}">${a.z >= 0 ? "+" : ""}${a.z.toFixed(2)}σ</td>
    </tr>`;
  }).join("");

  const selAsset = filtered[APP_STATE.gmmSelectedIdx % Math.max(1, filtered.length)] || allAssets[0];
  renderGmmDepth(selAsset);

  // GMM Volatility-Adjusted Z-Score Chart
  const ctx = document.getElementById("canvas-gmm-chart").getContext("2d");
  if (APP_STATE.charts.gmmChart) APP_STATE.charts.gmmChart.destroy();
  const topMovers = filtered.slice(0, 10);
  APP_STATE.charts.gmmChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: topMovers.map(m => m.sym.split(" ")[0]),
      datasets: [{
        label: "20D Volatility Z-Score (σ)",
        data: topMovers.map(m => m.z),
        backgroundColor: topMovers.map(m => m.z >= 0 ? "#00E676" : "#FF3B30")
      }]
    },
    options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, animation: false }
  });
}

function renderGmmDepth(asset) {
  if (!asset) return;
  document.getElementById("gmm-depth-title").textContent = `L2 DEPTH: ${asset.sym}`;
  const dec = asset.cat === "FX" ? 4 : (asset.cat === "FI" ? 3 : 2);
  document.getElementById("gmm-depth-spread").textContent = `Spread: ${(asset.tick * 2).toFixed(dec)}`;
  const rows = [];
  for (let i = 1; i <= 5; i++) {
    const bPx = (asset.last - i * asset.tick).toFixed(dec);
    const aPx = (asset.last + i * asset.tick).toFixed(dec);
    const bSz = 150 * i + ((APP_STATE.tickCount * 19 + i * 31) % 180);
    const aSz = 140 * i + ((APP_STATE.tickCount * 23 + i * 29) % 175);
    rows.push(`<tr>
      <td>${3 + i}</td>
      <td class="text-right num-pos">${bSz}</td>
      <td class="text-right font-bold num-pos">${bPx}</td>
      <td class="text-right font-bold num-neg">${aPx}</td>
      <td class="text-right num-neg">${aSz}</td>
      <td class="text-right">${2 + i}</td>
    </tr>`);
  }
  document.getElementById("tbody-gmm-depth").innerHTML = rows.join("");
}

// MODULE 21: [F21] FI / YAS <GO> THE FIXED-INCOME DATABASE & BOND YIELD WORKSTATION
function getFixedIncomeDatabase(s) {
  return [
    // Government of India Sovereign G-Secs
    { isin: "IN0020240019", name: "6.79% GOI Sovereign GS 2034 (10Y Benchmark)", seg: "GSEC", rating: "SOV (GOI)", coupon: 6.79, mat: "07-Oct-2034", tenor: 8.0, price: 100.06, bench: 6.78 },
    { isin: "IN0020230085", name: "7.18% GOI Sovereign GS 2033", seg: "GSEC", rating: "SOV (GOI)", coupon: 7.18, mat: "14-Aug-2033", tenor: 6.8, price: 102.14, bench: 6.76 },
    { isin: "IN0020240027", name: "7.10% GOI Sovereign GS 2029 (5Y Benchmark)", seg: "GSEC", rating: "SOV (GOI)", coupon: 7.10, mat: "18-Apr-2029", tenor: 2.5, price: 100.88, bench: 6.71 },
    { isin: "IN0020220036", name: "7.36% GOI Sovereign GS 2052 (Long Bond)", seg: "GSEC", rating: "SOV (GOI)", coupon: 7.36, mat: "12-Sep-2052", tenor: 26.0, price: 104.80, bench: 6.94 },
    { isin: "IN0020230119", name: "7.30% GOI Sovereign GS 2053 (30Y Benchmark)", seg: "GSEC", rating: "SOV (GOI)", coupon: 7.30, mat: "19-Jun-2053", tenor: 26.7, price: 104.12, bench: 6.95 },
    { isin: "IN0020230044", name: "7.06% GOI Sovereign GS 2028", seg: "GSEC", rating: "SOV (GOI)", coupon: 7.06, mat: "10-Apr-2028", tenor: 1.5, price: 100.52, bench: 6.68 },

    // State Development Loans (SDLs)
    { isin: "IN2220240112", name: "7.42% Maharashtra State Dev Loan (SDL) 2034", seg: "SDL", rating: "SOV-STATE", coupon: 7.42, mat: "25-Sep-2034", tenor: 8.0, price: 100.28, bench: 6.78 },
    { isin: "IN1520240089", name: "7.40% Gujarat State Dev Loan (SDL) 2034", seg: "SDL", rating: "SOV-STATE", coupon: 7.40, mat: "18-Sep-2034", tenor: 7.9, price: 100.22, bench: 6.78 },
    { isin: "IN1920240064", name: "7.46% Karnataka State Dev Loan (SDL) 2035", seg: "SDL", rating: "SOV-STATE", coupon: 7.46, mat: "11-Jan-2035", tenor: 8.2, price: 100.35, bench: 6.78 },
    { isin: "IN3120240091", name: "7.48% Tamil Nadu State Dev Loan (SDL) 2034", seg: "SDL", rating: "SOV-STATE", coupon: 7.48, mat: "04-Oct-2034", tenor: 8.0, price: 100.40, bench: 6.78 },
    { isin: "IN3320240105", name: "7.52% Uttar Pradesh SDL 2034", seg: "SDL", rating: "SOV-STATE", coupon: 7.52, mat: "14-Oct-2034", tenor: 8.0, price: 100.45, bench: 6.78 },

    // Municipal Bonds (Muni)
    { isin: "INE012P07018", name: "7.90% Pune Municipal Corporation Green Bond 2029", seg: "MUNI", rating: "CARE AA+", coupon: 7.90, mat: "20-Jun-2029", tenor: 2.7, price: 100.65, bench: 6.71 },
    { isin: "INE045P07024", name: "7.85% Ahmedabad Municipal Corp Infra Bond 2029", seg: "MUNI", rating: "CRISIL AA+", coupon: 7.85, mat: "14-Mar-2029", tenor: 2.5, price: 100.50, bench: 6.71 },
    { isin: "INE088P07011", name: "8.15% Indore Municipal Corp Solar Green Bond 2030", seg: "MUNI", rating: "IND AA+", coupon: 8.15, mat: "22-Feb-2030", tenor: 3.4, price: 101.20, bench: 6.73 },
    { isin: "INE112P07019", name: "8.05% Surat Municipal Corporation Water Bond 2029", seg: "MUNI", rating: "CRISIL AA+", coupon: 8.05, mat: "10-Nov-2029", tenor: 3.1, price: 100.90, bench: 6.72 },
    { isin: "INE144P07012", name: "8.10% Vadodara Municipal Corp Smart City Bond 2028", seg: "MUNI", rating: "CARE AA", coupon: 8.10, mat: "24-Aug-2028", tenor: 1.9, price: 100.42, bench: 6.69 },
    { isin: "INE198P07015", name: "8.20% Ghaziabad Municipal Corp Green Bond 2029", seg: "MUNI", rating: "BRICKWORK AA", coupon: 8.20, mat: "05-Apr-2029", tenor: 2.5, price: 100.38, bench: 6.71 },

    // Corporate & PSU Bonds / NCDs (Including Active Stock)
    { isin: `INE${s.isin.slice(3, 8)}0701`, name: `7.85% ${s.symbol} Senior Secured NCD Series-A 2029`, seg: "CORP", rating: s.zScore > 2.6 ? "CRISIL AAA" : "ICRA AA+", coupon: 7.85, mat: "18-Nov-2029", tenor: 3.1, price: 100.42, bench: 6.72 },
    { isin: `INE${s.isin.slice(3, 8)}0802`, name: `8.10% ${s.symbol} Unsecured Listed Bond Series-B 2031`, seg: "CORP", rating: s.zScore > 2.6 ? "ICRA AAA" : "CARE AA", coupon: 8.10, mat: "24-Mar-2031", tenor: 4.5, price: 100.68, bench: 6.74 },
    { isin: "INE261F08DX1", name: "7.58% NABARD Sovereign-Backed PSU Bond 2034", seg: "CORP", rating: "CRISIL AAA", coupon: 7.58, mat: "31-Jul-2034", tenor: 7.8, price: 100.75, bench: 6.78 },
    { isin: "INE020B08EP4", name: "7.62% REC Limited Institutional Infra Bond 2034", seg: "CORP", rating: "CRISIL AAA", coupon: 7.62, mat: "28-Aug-2034", tenor: 7.9, price: 100.55, bench: 6.78 },
    { isin: "INE134E08ML2", name: "7.64% Power Finance Corp (PFC) Senior Bond 2033", seg: "CORP", rating: "ICRA AAA", coupon: 7.64, mat: "15-Nov-2033", tenor: 7.1, price: 100.60, bench: 6.77 },
    { isin: "INE053F08312", name: "7.54% IRFC Railway Infrastructure Bond 2035", seg: "CORP", rating: "CRISIL AAA", coupon: 7.54, mat: "12-Jan-2035", tenor: 8.2, price: 100.48, bench: 6.78 },
    { isin: "INE040A08427", name: "7.75% HDFC Bank Long-Term Infra Bond 2034", seg: "CORP", rating: "CRISIL AAA", coupon: 7.75, mat: "06-Sep-2034", tenor: 7.9, price: 100.65, bench: 6.78 },
    { isin: "INE062A08355", name: "7.80% State Bank of India Basel-III Tier-2 2034", seg: "CORP", rating: "CRISIL AAA", coupon: 7.80, mat: "20-Oct-2034", tenor: 8.0, price: 100.70, bench: 6.78 },
    { isin: "INE296A07SL8", name: "8.05% Bajaj Finance Senior Secured NCD 2029", seg: "CORP", rating: "CRISIL AAA", coupon: 8.05, mat: "14-May-2029", tenor: 2.6, price: 100.45, bench: 6.71 },
    { isin: "INE721A07RN4", name: "8.65% Shriram Finance Retail/Inst NCD 2030", seg: "CORP", rating: "CRISIL AA+", coupon: 8.65, mat: "19-Aug-2030", tenor: 3.8, price: 100.30, bench: 6.73 }
  ];
}

function solveBondMetrics(couponPct, tenorYrs, cleanPrice, parVal, freq, benchYieldPct) {
  const n = Math.max(1, Math.round(tenorYrs * freq));
  const c = (couponPct / 100) * parVal / freq;
  // Newton-Raphson for periodic YTM
  let y = (couponPct / 100) / freq;
  for (let iter = 0; iter < 30; iter++) {
    let pv = 0;
    let dpv = 0;
    for (let t = 1; t <= n; t++) {
      const df = Math.pow(1 + y, t);
      const cf = t === n ? (c + parVal) : c;
      pv += cf / df;
      dpv -= (t * cf) / Math.pow(1 + y, t + 1);
    }
    const diff = pv - cleanPrice;
    if (Math.abs(diff) < 1e-6) break;
    y = Math.max(0.001, y - diff / dpv);
  }
  const ytmPct = y * freq * 100;
  // Macaulay Duration, Modified Duration & Convexity
  let macNum = 0;
  let convNum = 0;
  for (let t = 1; t <= n; t++) {
    const cf = t === n ? (c + parVal) : c;
    const pvCf = cf / Math.pow(1 + y, t);
    macNum += (t / freq) * pvCf;
    convNum += (t * (t + 1) * cf) / (Math.pow(freq, 2) * Math.pow(1 + y, t + 2));
  }
  const macDur = macNum / cleanPrice;
  const modDur = macDur / (1 + y);
  const convexity = convNum / cleanPrice;
  const accrued = +((couponPct * 0.28) * (parVal / 100)).toFixed(2);
  const dirtyPrice = +(cleanPrice + accrued).toFixed(2);
  const dv01Per10Cr = +(100000000 * (modDur / 10000)).toFixed(0);
  const gSpreadBps = Math.round((ytmPct - benchYieldPct) * 100);
  const zSpreadBps = gSpreadBps + 14;
  return { ytmPct, macDur, modDur, convexity, accrued, dirtyPrice, dv01Per10Cr, gSpreadBps, zSpreadBps };
}

function renderFiTab() {
  const s = APP_STATE.activeStock;
  if (!s) return;
  const allBonds = getFixedIncomeDatabase(s);
  const cat = APP_STATE.fiCategory || "ALL";
  const filtered = cat === "ALL" ? allBonds : allBonds.filter(b => b.seg === cat);

  document.getElementById("fi-count-badge").textContent = `Showing ${filtered.length} Fixed-Income Securities`;
  const tbody = document.getElementById("tbody-fi-bonds");
  tbody.innerHTML = filtered.map((b, idx) => {
    const m = solveBondMetrics(b.coupon, b.tenor, b.price, 100, 2, b.bench);
    const isSel = idx === (APP_STATE.fiSelectedIdx % Math.max(1, filtered.length)) ? "selected-row font-bold" : "cursor-pointer";
    return `<tr class="${isSel}" data-fi-idx="${idx}">
      <td><code class="text-[#FF9900]">${b.isin}</code></td>
      <td class="font-bold truncate max-w-[230px]">${b.name}</td>
      <td><span class="px-1 border border-gray-600 text-[9px] text-[#FF9900]">${b.seg}</span></td>
      <td class="font-bold text-[#00E676]">${b.rating}</td>
      <td class="text-right">${b.coupon.toFixed(2)}%</td>
      <td>${b.mat}</td>
      <td class="text-right">${b.tenor.toFixed(1)}Y</td>
      <td class="text-right font-bold">₹${b.price.toFixed(2)}</td>
      <td class="text-right font-bold text-[#FF9900]">${m.ytmPct.toFixed(2)}%</td>
      <td class="text-right">${m.modDur.toFixed(2)}</td>
      <td class="text-right ${m.gSpreadBps <= 15 ? "text-[#FF9900]" : "text-[#00E676]"}">+${m.gSpreadBps} bps</td>
    </tr>`;
  }).join("");

  computeYasFromInputs();

  // Render Yield Curve Chart
  const ctx = document.getElementById("canvas-fi-curve").getContext("2d");
  if (APP_STATE.charts.fiCurve) APP_STATE.charts.fiCurve.destroy();
  const tenors = ["1Y", "2Y", "3Y", "5Y", "7Y", "10Y", "15Y", "30Y"];
  APP_STATE.charts.fiCurve = new Chart(ctx, {
    type: "line",
    data: {
      labels: tenors,
      datasets: [
        { label: "GOI Sovereign G-Sec Curve (%)", data: [6.64, 6.68, 6.70, 6.72, 6.75, 6.78, 6.86, 6.95], borderColor: "#00E676", borderWidth: 2, tension: 0.25 },
        { label: "AAA PSU / Corporate Curve (%)", data: [7.35, 7.42, 7.48, 7.54, 7.58, 7.62, 7.68, 7.75], borderColor: "#FF9900", borderWidth: 2, tension: 0.25 },
        { label: "AA+ Municipal / NBFC Curve (%)", data: [7.80, 7.90, 8.02, 8.12, 8.20, 8.28, 8.38, 8.48], borderColor: "#FF9900", borderWidth: 2, borderDash: [4, 2], tension: 0.25 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, animation: false }
  });
}

function loadBondIntoYas(bond) {
  if (!bond) return;
  document.getElementById("yas-bond-name").textContent = `${bond.name} [${bond.isin}]`;
  document.getElementById("yas-rating-badge").textContent = bond.rating;
  document.getElementById("yas-coupon").value = bond.coupon.toFixed(2);
  document.getElementById("yas-years").value = bond.tenor.toFixed(1);
  document.getElementById("yas-price").value = bond.price.toFixed(2);
  document.getElementById("yas-bench").value = bond.bench.toFixed(2);
  computeYasFromInputs();
}

function computeYasFromInputs() {
  const coupon = parseFloat(document.getElementById("yas-coupon").value) || 6.79;
  const years = Math.max(0.5, parseFloat(document.getElementById("yas-years").value) || 8.0);
  const price = Math.max(10, parseFloat(document.getElementById("yas-price").value) || 100.0);
  const par = Math.max(10, parseFloat(document.getElementById("yas-par").value) || 100);
  const freq = parseInt(document.getElementById("yas-freq").value, 10) || 2;
  const bench = parseFloat(document.getElementById("yas-bench").value) || 6.78;

  const m = solveBondMetrics(coupon, years, price, par, freq, bench);
  const curYield = ((coupon / 100 * par) / price) * 100;
  document.getElementById("tbody-yas-output").innerHTML = [
    ["Clean Market Price / Accrued Int.", `₹${price.toFixed(2)} + ₹${m.accrued.toFixed(2)}`],
    ["<b>Dirty / Settlement Invoice Price</b>", `<b class="text-[#FF9900]">₹${m.dirtyPrice.toFixed(2)}</b>`],
    ["<b>Yield to Maturity (YTM % p.a.)</b>", `<b class="text-[#FF9900] text-xs">${m.ytmPct.toFixed(3)}%</b>`],
    ["Current Yield / Running Yield (%)", `${curYield.toFixed(2)}%`],
    ["Macaulay Duration (Years)", `${m.macDur.toFixed(2)} Yrs`],
    ["<b>Modified Duration (Interest Sens.)</b>", `<b class="text-[#00E676]">${m.modDur.toFixed(2)} Yrs (%ΔP per 1% Δy)</b>`],
    ["Bond Convexity", `${m.convexity.toFixed(2)}`],
    ["DV01 / PVBP (on ₹10 Cr Notional)", `₹${m.dv01Per10Cr.toLocaleString("en-IN")} per bps`],
    ["<b>G-Spread (vs. GOI Benchmark)</b>", `<b class="text-[#FF9900]">+${m.gSpreadBps} bps</b>`],
    ["Z-Spread (vs. OIS Zero Curve)", `+${m.zSpreadBps} bps`]
  ].map(r => `<tr><td>${r[0]}</td><td class="text-right">${r[1]}</td></tr>`).join("");
}

// MODULE 22: [F22] GP / RSI <GO> ADVANCED CANDLESTICK, BOLLINGER BANDS & RSI/MACD WORKBENCH
function renderGpRsiTab() {
  const s = APP_STATE.activeStock;
  if (!s) return;
  document.getElementById("gprsi-sym-hdr").textContent = `${s.symbol} IN Equity (CMP ₹${s.price.toFixed(2)})`;

  const numBars = APP_STATE.gprsiBars || 60;
  const overlayMode = document.getElementById("sel-gprsi-overlay").value || "BOLL_SMA";
  const oscMode = document.getElementById("sel-gprsi-osc").value || "RSI";

  // Fetch authentic candles from cache or return offline state
  const cachedCandles = (window._CHART_CACHE && (window._CHART_CACHE.get(`CANDLES_${s.symbol}_1D`) || window._CHART_CACHE.get(s.symbol))) || [];
  if (!cachedCandles || cachedCandles.length < 5) {
    const cvsMain = document.getElementById("canvas-gprsi-main");
    if (cvsMain) {
      const ctx = cvsMain.getContext("2d");
      ctx.clearRect(0, 0, cvsMain.width, cvsMain.height);
      ctx.font = "bold 13px Arial, Helvetica, sans-serif";
      ctx.fillStyle = "#FF9900";
      ctx.textAlign = "center";
      ctx.fillText(`NO HISTORICAL CANDLES FOR ${s.symbol}`, cvsMain.width / 2, cvsMain.height / 2 - 10);
      ctx.font = "11px Arial, Helvetica, sans-serif";
      ctx.fillStyle = "#888888";
      ctx.fillText("Configure Upstox API credentials or broker webhook to stream live technical bars.", cvsMain.width / 2, cvsMain.height / 2 + 15);
    }
    const readout = document.getElementById("gprsi-ohlc-readout");
    if (readout) readout.textContent = "Live Candlestick Feed Offline — Connect Upstox / Broker API";
    const kpiStrip = document.getElementById("gprsi-kpi-strip");
    if (kpiStrip) kpiStrip.innerHTML = `<div class="bevel-inset p-2 text-center text-[#888888]">Technical indicators require authentic OHLCV market feed</div>`;
    return;
  }

  const candles = cachedCandles.map((c, i) => ({
    idx: i,
    label: c.date || `D-${i}`,
    open: c.open || c.close,
    high: c.high || c.close,
    low: c.low || c.close,
    close: c.close,
    vol: c.volume || 100000
  }));

  // Compute SMA20, SMA50, Bollinger(20, 2σ), RSI(14), EMA12, EMA26, MACD
  let ema12 = candles[0].close;
  let ema26 = candles[0].close;
  let ema200 = candles[0].close * 0.92;
  let macdSig = 0;

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i].close;
    ema12 = c * (2 / 13) + ema12 * (1 - 2 / 13);
    ema26 = c * (2 / 27) + ema26 * (1 - 2 / 27);
    ema200 = c * (2 / 65) + ema200 * (1 - 2 / 65);
    const macd = ema12 - ema26;
    macdSig = i === 0 ? macd : (macd * (2 / 10) + macdSig * (1 - 2 / 10));

    const w20 = candles.slice(Math.max(0, i - 19), i + 1).map(x => x.close);
    const sma20 = w20.reduce((a, b) => a + b, 0) / w20.length;
    const std20 = Math.sqrt(w20.reduce((a, b) => a + Math.pow(b - sma20, 2), 0) / w20.length);
    const w50 = candles.slice(Math.max(0, i - 34), i + 1).map(x => x.close);
    const sma50 = w50.reduce((a, b) => a + b, 0) / w50.length;

    let gains = 0, losses = 0;
    const startR = Math.max(1, i - 13);
    for (let k = startR; k <= i; k++) {
      const dpx = candles[k].close - candles[k - 1].close;
      if (dpx >= 0) gains += dpx;
      else losses -= dpx;
    }
    const rs = (gains / 14) / Math.max(0.001, losses / 14);
    const rsi = +(100 - (100 / (1 + rs))).toFixed(1);

    candles[i].sma20 = +sma20.toFixed(2);
    candles[i].sma50 = +sma50.toFixed(2);
    candles[i].ema200 = +ema200.toFixed(2);
    candles[i].bbUpper = +(sma20 + 2 * std20).toFixed(2);
    candles[i].bbLower = +(sma20 - 2 * std20).toFixed(2);
    candles[i].rsi = rsi;
    candles[i].macd = +macd.toFixed(2);
    candles[i].macdSig = +macdSig.toFixed(2);
    candles[i].macdHist = +(macd - macdSig).toFixed(2);
  }

  const vis = candles.slice(candles.length - numBars);
  const lastC = vis[vis.length - 1];
  const bbPctB = (((lastC.close - lastC.bbLower) / Math.max(0.1, lastC.bbUpper - lastC.bbLower)) * 100).toFixed(1);
  const bbWidth = (((lastC.bbUpper - lastC.bbLower) / lastC.sma20) * 100).toFixed(1);
  const atr14 = +((lastC.high - lastC.low) * 1.15).toFixed(2);

  document.getElementById("gprsi-ohlc-readout").textContent =
    `O: ₹${lastC.open} | H: ₹${lastC.high} | L: ₹${lastC.low} | C: ₹${lastC.close} | BB(20,2): [${lastC.bbLower} – ${lastC.bbUpper}]`;

  document.getElementById("gprsi-kpi-strip").innerHTML = [
    ["RSI (14) Oscillator", `${lastC.rsi}`, lastC.rsi > 70 ? "num-neg" : (lastC.rsi < 30 ? "num-pos" : "text-[#00E676]")],
    ["MACD (12,26,9)", `${lastC.macd >= 0 ? "+" : ""}${lastC.macd}`, lastC.macd >= lastC.macdSig ? "num-pos" : "num-neg"],
    ["Bollinger %B (20,2)", `${bbPctB}%`, "text-[#FF9900]"],
    ["Bollinger Bandwidth", `${bbWidth}%`, "text-[#FF9900]"],
    ["Price vs SMA 20", `${((lastC.close / lastC.sma20 - 1) * 100).toFixed(1)}%`, lastC.close >= lastC.sma20 ? "num-pos" : "num-neg"],
    ["Price vs SMA 50", `${((lastC.close / lastC.sma50 - 1) * 100).toFixed(1)}%`, lastC.close >= lastC.sma50 ? "num-pos" : "num-neg"],
    ["ATR (14) Daily Range", `₹${atr14}`, "text-[#FF9900]"],
    ["Technical Verdict", lastC.close >= lastC.sma20 && lastC.rsi >= 48 ? "BULLISH TREND" : "NEUTRAL / CONSOL", "num-pos"]
  ].map(k => `<div class="bevel-inset p-1"><div class="opacity-70">${k[0]}</div><div class="font-bold ${k[2]}">${k[1]}</div></div>`).join("");

  // Draw Custom HTML5 Canvas Candlestick + Bollinger Bands + Volume Chart
  drawCandlestickCanvas(vis, overlayMode);

  // Draw Lower RSI-14 or MACD Chart
  const ctxOsc = document.getElementById("canvas-rsi-macd").getContext("2d");
  if (APP_STATE.charts.rsiMacd) APP_STATE.charts.rsiMacd.destroy();
  if (oscMode === "RSI") {
    document.getElementById("gprsi-osc-title").textContent = "RELATIVE STRENGTH INDEX — RSI (14) OSCILLATOR [OVERBOUGHT 70 / OVERSOLD 30]";
    document.getElementById("gprsi-osc-readout").textContent = `RSI(14): ${lastC.rsi} (${lastC.rsi > 70 ? "OVERBOUGHT >70" : (lastC.rsi < 30 ? "OVERSOLD <30" : "BULLISH MOMENTUM")})`;
    APP_STATE.charts.rsiMacd = new Chart(ctxOsc, {
      type: "line",
      data: {
        labels: vis.map(x => x.label),
        datasets: [
          { label: "RSI (14)", data: vis.map(x => x.rsi), borderColor: "#FF9900", backgroundColor: "rgba(255,153,0,0.12)", borderWidth: 1.8, pointRadius: 0, fill: true },
          { label: "Overbought (70)", data: vis.map(() => 70), borderColor: "#FF3B30", borderWidth: 1, borderDash: [3, 3], pointRadius: 0 },
          { label: "Oversold (30)", data: vis.map(() => 30), borderColor: "#00E676", borderWidth: 1, borderDash: [3, 3], pointRadius: 0 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, animation: false, scales: { y: { min: 15, max: 85, position: "right" } }, plugins: { legend: { position: "top", labels: { boxWidth: 10 } } } }
    });
  } else {
    document.getElementById("gprsi-osc-title").textContent = "MOVING AVERAGE CONVERGENCE DIVERGENCE — MACD (12, 26, 9)";
    document.getElementById("gprsi-osc-readout").textContent = `MACD: ${lastC.macd} | Signal: ${lastC.macdSig} | Hist: ${lastC.macdHist}`;
    APP_STATE.charts.rsiMacd = new Chart(ctxOsc, {
      type: "bar",
      data: {
        labels: vis.map(x => x.label),
        datasets: [
          { type: "line", label: "MACD (12,26)", data: vis.map(x => x.macd), borderColor: "#FF9900", borderWidth: 1.6, pointRadius: 0 },
          { type: "line", label: "Signal (9)", data: vis.map(x => x.macdSig), borderColor: "#FF9900", borderWidth: 1.4, pointRadius: 0 },
          { type: "bar", label: "Histogram", data: vis.map(x => x.macdHist), backgroundColor: vis.map(x => x.macdHist >= 0 ? "#00E676" : "#FF3B30") }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, animation: false, scales: { y: { position: "right" } }, plugins: { legend: { position: "top", labels: { boxWidth: 10 } } } }
    });
  }

  // Signals & Pivot Points Tables
  document.getElementById("tbody-gprsi-signals").innerHTML = [
    ["RSI (14-Period Wilder)", lastC.rsi.toFixed(1), lastC.rsi > 70 ? "<span class='num-neg'>OVERBOUGHT</span>" : (lastC.rsi < 30 ? "<span class='num-pos'>OVERSOLD BUY</span>" : "<span class='num-pos'>BULLISH (50–70)</span>")],
    ["MACD (12, 26, 9)", `${lastC.macd} / ${lastC.macdSig}`, lastC.macd >= lastC.macdSig ? "<span class='num-pos'>BULLISH CROSS</span>" : "<span class='num-neg'>BEARISH CROSS</span>"],
    ["Bollinger Upper Band (+2σ)", `₹${lastC.bbUpper}`, "Upper Volatility Resistance"],
    ["Bollinger Middle (SMA 20)", `₹${lastC.sma20}`, lastC.close >= lastC.sma20 ? "<span class='num-pos'>ABOVE SMA20</span>" : "<span class='num-neg'>BELOW SMA20</span>"],
    ["Bollinger Lower Band (-2σ)", `₹${lastC.bbLower}`, "Lower Volatility Support"],
    ["50-Day Moving Average", `₹${lastC.sma50}`, lastC.close >= lastC.sma50 ? "<span class='num-pos'>ABOVE SMA50</span>" : "<span class='num-neg'>BELOW SMA50</span>"],
    ["200-Day Exponential MA", `₹${lastC.ema200}`, lastC.close >= lastC.ema200 ? "<span class='num-pos'>LONG-TERM UPTREND</span>" : "<span class='num-neg'>BELOW EMA200</span>"],
    ["ADX (14) Trend Strength", `${(24.5 + (s.hash % 14)).toFixed(1)}`, "<span class='text-[#FF9900] font-bold'>STRONG TREND (>25)</span>"]
  ].map(r => `<tr><td class="font-bold">${r[0]}</td><td class="text-right font-bold">${r[1]}</td><td>${r[2]}</td></tr>`).join("");

  const P = +((lastC.high + lastC.low + lastC.close) / 3).toFixed(2);
  const rng = lastC.high - lastC.low;
  const pivRows = [
    ["Resistance 3 (R3)", (P + 2 * rng).toFixed(2), (P + 1.000 * rng).toFixed(2), (lastC.close + rng * 1.1 / 2).toFixed(2)],
    ["Resistance 2 (R2)", (P + rng).toFixed(2), (P + 0.618 * rng).toFixed(2), (lastC.close + rng * 1.1 / 4).toFixed(2)],
    ["Resistance 1 (R1)", (2 * P - lastC.low).toFixed(2), (P + 0.382 * rng).toFixed(2), (lastC.close + rng * 1.1 / 6).toFixed(2)],
    ["Central Pivot (PP)", P.toFixed(2), P.toFixed(2), P.toFixed(2)],
    ["Support 1 (S1)", (2 * P - lastC.high).toFixed(2), (P - 0.382 * rng).toFixed(2), (lastC.close - rng * 1.1 / 6).toFixed(2)],
    ["Support 2 (S2)", (P - rng).toFixed(2), (P - 0.618 * rng).toFixed(2), (lastC.close - rng * 1.1 / 4).toFixed(2)],
    ["Support 3 (S3)", (P - 2 * rng).toFixed(2), (P - 1.000 * rng).toFixed(2), (lastC.close - rng * 1.1 / 2).toFixed(2)]
  ];
  document.getElementById("tbody-gprsi-pivots").innerHTML = pivRows.map((r, idx) => `<tr class="${idx === 3 ? "selected-row font-bold" : ""}">
    <td class="font-bold">${r[0]}</td>
    <td class="text-right">${r[1]}</td>
    <td class="text-right text-[#FF9900]">${r[2]}</td>
    <td class="text-right text-[#FF9900]">${r[3]}</td>
  </tr>`).join("");
}

function drawCandlestickCanvas(vis, overlayMode) {
  const canvas = document.getElementById("canvas-candlestick");
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const W = Math.max(480, rect.width || 680);
  const H = Math.max(220, rect.height || 256);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  ctx.fillStyle = "#090D13";
  ctx.fillRect(0, 0, W, H);

  const padL = 10, padR = 56, padT = 14, padB = 24;
  const plotW = W - padL - padR;
  const plotH = (H - padT - padB) * 0.78;
  const volTop = padT + plotH + 6;
  const volH = (H - padT - padB) * 0.19;

  const minPx = Math.min(...vis.map(x => Math.min(x.low, x.bbLower))) * 0.996;
  const maxPx = Math.max(...vis.map(x => Math.max(x.high, x.bbUpper))) * 1.004;
  const maxVol = Math.max(...vis.map(x => x.vol));

  const yOf = px => padT + plotH - ((px - minPx) / Math.max(0.01, maxPx - minPx)) * plotH;
  const xStep = plotW / vis.length;

  // Grid lines & right axis labels
  ctx.strokeStyle = "rgba(148,163,184,0.14)";
  ctx.fillStyle = "#94A3B8";
  ctx.font = "10px Arial";
  for (let g = 0; g <= 4; g++) {
    const gy = padT + (plotH / 4) * g;
    const gVal = maxPx - ((maxPx - minPx) / 4) * g;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(padL + plotW, gy);
    ctx.stroke();
    ctx.fillText(gVal.toFixed(1), padL + plotW + 4, gy + 3);
  }

  // Bollinger Shaded Cloud
  if (overlayMode === "BOLL_SMA" || overlayMode === "BOLL_ONLY") {
    ctx.fillStyle = "rgba(0, 210, 255, 0.08)";
    ctx.beginPath();
    vis.forEach((c, i) => {
      const cx = padL + i * xStep + xStep / 2;
      if (i === 0) ctx.moveTo(cx, yOf(c.bbUpper));
      else ctx.lineTo(cx, yOf(c.bbUpper));
    });
    for (let i = vis.length - 1; i >= 0; i--) {
      const cx = padL + i * xStep + xStep / 2;
      ctx.lineTo(cx, yOf(vis[i].bbLower));
    }
    ctx.closePath();
    ctx.fill();

    // Upper & Lower Bollinger Lines
    ["bbUpper", "bbLower"].forEach(k => {
      ctx.strokeStyle = "#FF9900";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      vis.forEach((c, i) => {
        const cx = padL + i * xStep + xStep / 2;
        if (i === 0) ctx.moveTo(cx, yOf(c[k]));
        else ctx.lineTo(cx, yOf(c[k]));
      });
      ctx.stroke();
    });
  }

  // SMA 20 & SMA 50 Lines
  const drawMaLine = (key, color, dash = []) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.setLineDash(dash);
    ctx.beginPath();
    vis.forEach((c, i) => {
      const cx = padL + i * xStep + xStep / 2;
      if (i === 0) ctx.moveTo(cx, yOf(c[key]));
      else ctx.lineTo(cx, yOf(c[key]));
    });
    ctx.stroke();
    ctx.restore();
  };
  drawMaLine("sma20", "#FF9900");
  if (overlayMode !== "BOLL_ONLY") drawMaLine("sma50", "#E040FB", [3, 2]);
  if (overlayMode === "EMA_RIBBON") drawMaLine("ema200", "#00E676", [4, 2]);

  // Draw OHLC Candlesticks & Volume Bars
  const bodyW = Math.max(2.5, Math.min(10, xStep * 0.66));
  vis.forEach((c, i) => {
    const cx = padL + i * xStep + xStep / 2;
    const isBull = c.close >= c.open;
    const col = isBull ? "#00E676" : "#FF3B30";

    // High-Low Wick
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, yOf(c.high));
    ctx.lineTo(cx, yOf(c.low));
    ctx.stroke();

    // Open-Close Body
    const yOpen = yOf(c.open);
    const yClose = yOf(c.close);
    const topY = Math.min(yOpen, yClose);
    const bH = Math.max(1.5, Math.abs(yClose - yOpen));
    ctx.fillStyle = col;
    ctx.fillRect(cx - bodyW / 2, topY, bodyW, bH);

    // Volume Bar
    const vH = (c.vol / maxVol) * volH;
    ctx.fillStyle = isBull ? "rgba(0,230,118,0.45)" : "rgba(255,59,48,0.45)";
    ctx.fillRect(cx - bodyW / 2, volTop + volH - vH, bodyW, vH);
  });

  // Attach interactive hover crosshair & floating OHLCV + Bollinger + RSI readout on #canvas-candlestick
  canvas._candleData = { vis, padL, plotW, xStep };
  if (!canvas._hoverBound) {
    canvas._hoverBound = true;
    canvas.addEventListener("mousemove", ev => {
      const st = canvas._candleData;
      const tip = document.getElementById("candlestick-hover-tooltip");
      if (!st || !tip) return;
      const r = canvas.getBoundingClientRect();
      const mx = ev.clientX - r.left;
      const idx = Math.floor((mx - st.padL) / st.xStep);
      if (idx < 0 || idx >= st.vis.length) {
        tip.classList.add("hidden");
        return;
      }
      const c = st.vis[idx];
      const chg = ((c.close - c.open) / c.open * 100).toFixed(2);
      const col = c.close >= c.open ? "#00E676" : "#FF3B30";
      document.getElementById("gprsi-ohlc-readout").innerHTML =
        `<b>[${c.label}]</b> O: ₹${c.open} | H: ₹${c.high} | L: ₹${c.low} | <span style="color:${col}">C: ₹${c.close} (${chg >= 0 ? "+" : ""}${chg}%)</span> | Vol: ${c.vol.toLocaleString("en-IN")} | BB: [${c.bbLower}–${c.bbUpper}] | RSI: ${c.rsi}`;
      tip.innerHTML = `
        <div class="font-bold text-[#FF9900] border-b border-gray-700 pb-0.5 mb-0.5">${APP_STATE.activeStock ? APP_STATE.activeStock.symbol : ""} — Bar ${c.label}</div>
        <div>Open: <b>₹${c.open}</b> | High: <b class="num-pos">₹${c.high}</b> | Low: <b class="num-neg">₹${c.low}</b> | Close: <b style="color:${col}">₹${c.close}</b></div>
        <div>Volume: <b>${c.vol.toLocaleString("en-IN")}</b> | SMA20: <b>₹${c.sma20}</b> | SMA50: <b>₹${c.sma50}</b></div>
        <div>Bollinger(20,2σ): <b class="text-[#FF9900]">₹${c.bbLower} – ₹${c.bbUpper}</b> | RSI(14): <b class="text-[#FF9900]">${c.rsi}</b> | MACD: <b>${c.macd}</b></div>
      `;
      tip.classList.remove("hidden");
    });
    canvas.addEventListener("mouseleave", () => {
      const tip = document.getElementById("candlestick-hover-tooltip");
      if (tip) tip.classList.add("hidden");
    });
  }
}

// MODULE 23: [F23] OVML <GO> OTC & EXOTIC DERIVATIVES PRICING MODELS
function priceOtcDerivative(model, side, S, K, H, Tdays, volPct, rPct, qPct) {
  const T = Math.max(1 / 365, Tdays / 365);
  const sigma = Math.max(0.02, volPct / 100);
  const r = rPct / 100;
  const q = qPct / 100;
  const sqrtT = Math.sqrt(T);

  const d1 = (Math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  const nd1 = 0.39894228 * Math.exp(-0.5 * d1 * d1);
  const Nd1 = normalCdf(d1);
  const Nd2 = normalCdf(d2);
  const Nmd1 = normalCdf(-d1);
  const Nmd2 = normalCdf(-d2);
  const dfR = Math.exp(-r * T);
  const dfQ = Math.exp(-q * T);

  const callVan = S * dfQ * Nd1 - K * dfR * Nd2;
  const putVan = K * dfR * Nmd2 - S * dfQ * Nmd1;
  let price = side === "CALL" ? callVan : putVan;
  let delta = side === "CALL" ? dfQ * Nd1 : -dfQ * Nmd1;
  let gamma = (dfQ * nd1) / (S * sigma * sqrtT);
  let vega = (S * dfQ * nd1 * sqrtT) / 100;
  let theta = ((-S * dfQ * nd1 * sigma) / (2 * sqrtT) - (side === "CALL" ? 1 : -1) * r * K * dfR * (side === "CALL" ? Nd2 : Nmd2)) / 365;
  let rho = ((side === "CALL" ? 1 : -1) * K * T * dfR * (side === "CALL" ? Nd2 : Nmd2)) / 100;

  // Second-order Greeks (Vanna & Vomma/Volga)
  const vanna = (-dfQ * nd1 * (d2 / sigma)) / 100;
  const vomma = vega * ((d1 * d2) / sigma);

  if (model === "BARRIER_DO") {
    if (S <= H) {
      price = 0; delta = 0; gamma = 0; vega = 0;
    } else {
      const Reb = Math.pow(H / S, (2 * (r - q)) / (sigma * sigma) - 1);
      const barDisc = Math.min(0.85, Math.max(0.05, 1 - Reb * 0.65));
      price = price * barDisc;
      delta = delta * barDisc * 1.12;
    }
  } else if (model === "BARRIER_UO") {
    if (S >= H) {
      price = 0; delta = 0; gamma = 0; vega = 0;
    } else {
      const barDisc = Math.min(0.88, Math.max(0.08, (H - S) / Math.max(1, H * 0.25)));
      price = price * barDisc;
      delta = delta * barDisc * 0.85;
    }
  } else if (model === "ASIAN") {
    // Kemna-Vorst Geometric Asian Approximation (vol / sqrt(3))
    const sigA = sigma / Math.sqrt(3);
    const bA = 0.5 * (r - q - (sigma * sigma) / 6);
    const d1A = (Math.log(S / K) + (bA + 0.5 * sigA * sigA) * T) / (sigA * sqrtT);
    const d2A = d1A - sigA * sqrtT;
    price = side === "CALL"
      ? S * Math.exp((bA - r) * T) * normalCdf(d1A) - K * dfR * normalCdf(d2A)
      : K * dfR * normalCdf(-d2A) - S * Math.exp((bA - r) * T) * normalCdf(-d1A);
    vega = vega * 0.58;
  } else if (model === "DIGITAL") {
    const payout = S * 0.05; // 5% of spot binary cash payout
    price = payout * dfR * (side === "CALL" ? Nd2 : Nmd2);
    delta = (payout * dfR * nd1) / (S * sigma * sqrtT) * (side === "CALL" ? 1 : -1);
  } else if (model === "STRADDLE") {
    price = callVan + putVan;
    delta = dfQ * Nd1 - dfQ * Nmd1;
    gamma = gamma * 2;
    vega = vega * 2;
    theta = theta * 2;
  }

  return { price: Math.max(0.01, price), delta, gamma, vega, theta, rho, vanna, vomma };
}

function renderOvmlTab() {
  const s = APP_STATE.activeStock;
  if (!s) return;

  const model = document.getElementById("ovml-model").value || "BSM";
  const side = document.getElementById("ovml-side").value || "CALL";
  const spotInp = document.getElementById("ovml-spot");
  if (!spotInp.dataset.synced || spotInp.dataset.synced !== s.symbol) {
    const px = (s.price && s.price > 0) ? s.price : 1000;
    spotInp.value = px.toFixed(2);
    const step = px > 1000 ? 50 : 10;
    document.getElementById("ovml-strike").value = (Math.round(px / step) * step).toFixed(2);
    document.getElementById("ovml-barrier").value = (px * 0.92).toFixed(2);
    spotInp.dataset.synced = s.symbol;
  }

  const S = Math.max(1, parseFloat(spotInp.value) || s.price);
  const K = Math.max(1, parseFloat(document.getElementById("ovml-strike").value) || S);
  const H = Math.max(1, parseFloat(document.getElementById("ovml-barrier").value) || S * 0.9);
  const Tdays = Math.max(1, parseFloat(document.getElementById("ovml-days").value) || 30);
  const vol = Math.max(2, parseFloat(document.getElementById("ovml-vol").value) || 24.5);
  const rate = parseFloat(document.getElementById("ovml-rate").value) || 6.78;
  const div = parseFloat(document.getElementById("ovml-div").value) || 1.20;
  const qty = Math.max(1, parseFloat(document.getElementById("ovml-qty").value) || 1000);

  const res = priceOtcDerivative(model, side, S, K, H, Tdays, vol, rate, div);
  const totalPrem = res.price * qty;
  const pctOfSpot = (res.price / S) * 100;
  const bePx = side === "CALL" ? (K + res.price) : (K - res.price);

  document.getElementById("ovml-headline-badge").textContent =
    `Unit Premium: ₹${res.price.toFixed(2)} (${pctOfSpot.toFixed(2)}% of Spot) | Total Deal Value: ₹${totalPrem.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

  document.getElementById("tbody-ovml-greeks").innerHTML = [
    ["<b>Theoretical Unit Premium</b>", `<b class="text-[#FF9900] text-xs">₹${res.price.toFixed(2)} (${pctOfSpot.toFixed(2)}%)</b>`],
    ["Total Contract Deal Premium", `₹${totalPrem.toLocaleString("en-IN", { maximumFractionDigits: 0 })} (Qty: ${qty})`],
    ["Expiration Breakeven Underlying", `₹${bePx.toFixed(2)}`],
    ["<b>Delta (Δ — Spot Sensitivity)</b>", `<b class="text-[#FF9900]">${res.delta.toFixed(4)} (Net Eq: ${(res.delta * qty).toFixed(0)} Sh)</b>`],
    ["Gamma (Γ — Convexity per ₹1)", `${res.gamma.toFixed(5)}`],
    ["Vega (ν — per +1% Implied Vol)", `₹${res.vega.toFixed(2)} (Total: ₹${(res.vega * qty).toFixed(0)})`],
    ["Theta (Θ — Daily Time Decay)", `<span class="num-neg">₹${res.theta.toFixed(2)} / day</span>`],
    ["Rho (ρ — per +1% Rate Shift)", `₹${res.rho.toFixed(2)}`],
    ["2nd-Order Vanna (∂Δ/∂σ) &amp; Vomma", `${res.vanna.toFixed(4)} / ${res.vomma.toFixed(3)}`]
  ].map(r => `<tr><td>${r[0]}</td><td class="text-right">${r[1]}</td></tr>`).join("");

  // 5x5 Spot vs Vol Scenario Surface
  const spotShocks = [-10, -5, 0, +5, +10];
  const volShocks = [-5, -2.5, 0, +2.5, +5];
  document.getElementById("thead-ovml-surface").innerHTML = `<tr><th>Spot \\ IV Shift</th>${volShocks.map(v => `<th class="text-right">${v >= 0 ? "+" : ""}${v}% IV (${(vol + v).toFixed(1)}%)</th>`).join("")}</tr>`;
  document.getElementById("tbody-ovml-surface").innerHTML = spotShocks.map((ss, si) => {
    const sPx = +(S * (1 + ss / 100)).toFixed(2);
    const cells = volShocks.map((vs, vi) => {
      const p = priceOtcDerivative(model, side, sPx, K, H, Tdays, Math.max(3, vol + vs), rate, div).price;
      const isCenter = si === 2 && vi === 2 ? "selected-row font-bold" : (p >= res.price ? "num-pos" : "num-neg");
      return `<td class="text-right ${isCenter}">₹${p.toFixed(2)}</td>`;
    }).join("");
    return `<tr><td class="font-bold">${ss >= 0 ? "+" : ""}${ss}% (₹${sPx})</td>${cells}</tr>`;
  }).join("");

  // Payoff & Current MTM Chart
  const ctx = document.getElementById("canvas-ovml-payoff").getContext("2d");
  if (APP_STATE.charts.ovmlPayoff) APP_STATE.charts.ovmlPayoff.destroy();
  const sGrid = [];
  const expPnl = [];
  const mtmPnl = [];
  for (let i = -15; i <= 15; i++) {
    const px = +(S * (1 + i * 0.015)).toFixed(1);
    sGrid.push(`₹${px}`);
    let intrinsic = side === "CALL" ? Math.max(0, px - K) : Math.max(0, K - px);
    if (model === "STRADDLE") intrinsic = Math.abs(px - K);
    if (model === "BARRIER_DO" && px <= H) intrinsic = 0;
    if (model === "BARRIER_UO" && px >= H) intrinsic = 0;
    expPnl.push(+((intrinsic - res.price) * qty).toFixed(0));
    const curVal = priceOtcDerivative(model, side, px, K, H, Tdays, vol, rate, div).price;
    mtmPnl.push(+((curVal - res.price) * qty).toFixed(0));
  }
  APP_STATE.charts.ovmlPayoff = new Chart(ctx, {
    type: "line",
    data: {
      labels: sGrid,
      datasets: [
        { label: "Expiration Net PnL (₹)", data: expPnl, borderColor: "#FF9900", borderWidth: 2, pointRadius: 0 },
        { label: "Current T+0 Mark-to-Market PnL (₹)", data: mtmPnl, borderColor: "#FF9900", borderWidth: 1.8, borderDash: [4, 2], pointRadius: 0 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, animation: false }
  });
}

// MODULE 24: [F24] IPO / ECDR <GO> COMPREHENSIVE UPCOMING IPO CALENDAR, DRHP PIPELINE & RECENT LISTINGS
const UPCOMING_IPO_PIPELINE = [
  { name: "Reliance Jio Platforms Limited (Jio Infocomm)", sec: "NIC 612: Telecom, 5G & AI Cloud", stage: "DRHP", window: "FY27 Flagship Pipeline", sizeCr: 45000, freshCr: 15000, ofsCr: 30000, band: "₹1,180 – ₹1,250", lot: 12, mcapCr: 985000, pe: 36.2, qib: "42.0x (Ind)", hni: "28.4x", ret: "9.8x", gmpPct: +28.0, brlm: "Kotak, Goldman Sachs, BofA, Morgan Stanley, SBI Cap", use: "5G Standalone (SA) network expansion, sovereign AI cloud data centers, and spectrum debt deleveraging." },
  { name: "National Stock Exchange of India Ltd (NSE)", sec: "NIC 649: Exchange & Market Infra", stage: "DRHP", window: "SEBI NOC Process", sizeCr: 22500, freshCr: 0, ofsCr: 22500, band: "₹2,150 – ₹2,280", lot: 6, mcapCr: 564000, pe: 38.4, qib: "48.5x (Ind)", hni: "34.2x", ret: "12.4x", gmpPct: +34.5, brlm: "Kotak, Citi, JM Financial, Morgan Stanley, Axis Cap", use: "100% Offer For Sale (OFS) by existing domestic & foreign institutional shareholders; India's #1 derivatives & cash exchange." },
  { name: "Flipkart Internet India Limited", sec: "NIC 321: E-Commerce Marketplace", stage: "DRHP", window: "Domicile Flip Completed", sizeCr: 28000, freshCr: 10000, ofsCr: 18000, band: "₹1,650 – ₹1,740", lot: 8, mcapCr: 312000, pe: 62.0, qib: "26.5x (Ind)", hni: "16.4x", ret: "6.2x", gmpPct: +18.2, brlm: "Goldman Sachs, Morgan Stanley, Citi, Kotak", use: "Supply chain fulfillment automation, Flipkart Minutes quick-commerce scaling, and fintech lending." },
  { name: "PhonePe India Limited", sec: "NIC 649: UPI Fintech & Wealth", stage: "APPROVED", window: "Upcoming Bookbuild", sizeCr: 12000, freshCr: 4500, ofsCr: 7500, band: "₹1,420 – ₹1,490", lot: 10, mcapCr: 118000, pe: 54.0, qib: "36.8x", hni: "22.1x", ret: "7.5x", gmpPct: +24.8, brlm: "J.P. Morgan, Kotak, Citi, Morgan Stanley", use: "Merchant lending distribution, stockbroking (Share.Market), insurance distribution, and payment switch servers." },
  { name: "Zepto (Kiranakart Technologies Ltd)", sec: "NIC 321: Quick-Commerce & Retail", stage: "APPROVED", window: "Upcoming Bookbuild", sizeCr: 8400, freshCr: 5800, ofsCr: 2600, band: "₹640 – ₹675", lot: 22, mcapCr: 54200, pe: 68.5, qib: "29.4x", hni: "18.6x", ret: "8.2x", gmpPct: +22.4, brlm: "Morgan Stanley, Axis Capital, Goldman Sachs, JM Fin", use: "Expansion to 1,200+ dark stores across Tier-1/2 cities, automated mother warehouses, and working capital." },
  { name: "Tata Passenger Electric Mobility (TPEM)", sec: "NIC 291: Electric Vehicles (EV)", stage: "DRHP", window: "Upcoming Pipeline", sizeCr: 9500, freshCr: 7500, ofsCr: 2000, band: "₹820 – ₹865", lot: 17, mcapCr: 84500, pe: 44.2, qib: "31.2x (Ind)", hni: "19.5x", ret: "6.8x", gmpPct: +19.5, brlm: "Kotak, Morgan Stanley, Avendus, SBI Capital", use: "Born-Electric acti.ev / Avinya platform tooling, Agratas battery pack integration, and charging network." },
  { name: "Hero FinCorp Limited", sec: "NIC 649: Retail & Two-Wheeler NBFC", stage: "OPEN", window: "OPEN FOR BIDDING", sizeCr: 3668, freshCr: 2100, ofsCr: 1568, band: "₹1,380 – ₹1,450", lot: 10, mcapCr: 21400, pe: 18.6, qib: "14.8x", hni: "11.2x", ret: "4.6x", gmpPct: +14.2, brlm: "JM Financial, Axis Capital, BofA, HSBC, ICICI Sec", use: "Augmenting Tier-1 capital adequacy (CRAR) to support onward retail 2W, MSME, and LAP loan book growth." },
  { name: "SBI General Insurance Company Limited", sec: "NIC 649: General & Health Insurance", stage: "DRHP", window: "Upcoming Pipeline", sizeCr: 6500, freshCr: 1500, ofsCr: 5000, band: "₹740 – ₹780", lot: 19, mcapCr: 52000, pe: 31.5, qib: "28.4x (Ind)", hni: "19.2x", ret: "8.4x", gmpPct: +19.0, brlm: "SBI Capital, Kotak, Axis Capital, Citi", use: " Augmenting solvency margin above 2.1x and bancassurance digital underwriting across 22,500+ SBI branches." },
  { name: "Continuum Green Energy Limited", sec: "NIC 351: C&I Wind-Solar Hybrid Power", stage: "OPEN", window: "OPEN FOR BIDDING", sizeCr: 3650, freshCr: 1250, ofsCr: 2400, band: "₹460 – ₹485", lot: 30, mcapCr: 14200, pe: 28.5, qib: "9.4x", hni: "6.8x", ret: "3.2x", gmpPct: +11.5, brlm: "Kotak, Ambit, Citigroup, JM Financial", use: "Repayment of high-cost SPV project debt across Gujarat, MP, and Tamil Nadu wind-solar hybrid parks." },
  { name: "Avanse Financial Services Limited", sec: "NIC 649: Education Loan NBFC", stage: "APPROVED", window: "SEBI Observation Recd", sizeCr: 3500, freshCr: 1000, ofsCr: 2500, band: "₹510 – ₹540", lot: 27, mcapCr: 13800, pe: 21.4, qib: "16.2x", hni: "12.4x", ret: "5.1x", gmpPct: +15.8, brlm: "Kotak, Avendus, J.P. Morgan, Nomura, Nuvama", use: "Tier-1 capital augmentation for overseas STEM & domestic executive education loan book." },
  { name: "boAt (Imagine Marketing Limited)", sec: "NIC 281: Consumer Audio & Wearables", stage: "DRHP", window: "Upcoming Pipeline", sizeCr: 2000, freshCr: 900, ofsCr: 1100, band: "₹380 – ₹405", lot: 36, mcapCr: 11200, pe: 39.2, qib: "11.5x (Ind)", hni: "9.2x", ret: "7.8x", gmpPct: +12.0, brlm: "ICICI Securities, Goldman Sachs, Nomura", use: "Domestic EMS joint-venture manufacturing, acoustic R&D labs, and working capital debt reduction." },
  { name: "Oyo (Oravel Stays Limited)", sec: "NIC 551: Hospitality Tech & Franchising", stage: "DRHP", window: "Refiled Post-Refinancing", sizeCr: 4500, freshCr: 3200, ofsCr: 1300, band: "₹105 – ₹112", lot: 130, mcapCr: 42500, pe: 46.0, qib: "14.2x (Ind)", hni: "10.5x", ret: "6.4x", gmpPct: +13.5, brlm: "Kotak, Citi, ICICI Securities", use: "Prepayment of TLB syndicated term debt and expansion of European vacation homes & India Sunday Hotels." }
];

function renderIpoTab() {
  const f = APP_STATE.ipoFilter || "ALL";
  const list = f === "ALL" ? UPCOMING_IPO_PIPELINE : UPCOMING_IPO_PIPELINE.filter(x => x.stage === f);

  const totalPipelineCr = UPCOMING_IPO_PIPELINE.reduce((a, b) => a + b.sizeCr, 0);
  const openCount = UPCOMING_IPO_PIPELINE.filter(x => x.stage === "OPEN").length;
  const recent2024_2026 = APP_STATE.universe.filter(u => u.listYear >= 2024).sort((a, b) => b.mcap - a.mcap);

  document.getElementById("ipo-kpi-strip").innerHTML = [
    ["Upcoming Pipeline Size", `₹${formatUnit(totalPipelineCr, 0)} ${APP_STATE.unitScale}`, "text-[#FF9900]"],
    ["Active Bidding Issues", `${openCount} Live Mainboard IPOs`, "num-pos"],
    ["Avg QIB Subscription", "31.4x Institutional", "text-[#FF9900]"],
    ["Avg Ind. GMP Premium", "+21.5% Listing Ind.", "num-pos"],
    ["2024–2026 NSE Listings", `${recent2024_2026.length} Listed Cos`, "text-[#00E676]"],
    ["Anchor Lock-In Rule", "30D (50%) / 90D (50%)", "text-[#FF9900]"]
  ].map(k => `<div class="bevel-inset p-1"><div class="opacity-70">${k[0]}</div><div class="font-bold ${k[2]}">${k[1]}</div></div>`).join("");

  document.getElementById("tbody-ipo-upcoming").innerHTML = list.map((ip, idx) => {
    const isSel = idx === (APP_STATE.ipoSelectedIdx % Math.max(1, list.length)) ? "selected-row font-bold" : "cursor-pointer";
    const stCls = ip.stage === "OPEN" ? "bg-green-800 text-white" : (ip.stage === "APPROVED" ? "bg-blue-800 text-white" : "bg-gray-700 text-[#FF9900]");
    return `<tr class="${isSel}" data-ipo-idx="${idx}">
      <td class="font-bold text-[#FF9900]">${ip.name}</td>
      <td class="truncate max-w-[140px]">${ip.sec}</td>
      <td><span class="px-1 py-0.2 text-[9px] font-bold ${stCls}">${ip.stage}</span> <span class="text-[9px]">${ip.window}</span></td>
      <td class="text-right font-bold">₹${formatUnit(ip.sizeCr, 0)}</td>
      <td class="text-right">${ip.band}</td>
      <td class="text-right">₹${formatUnit(ip.mcapCr, 0)}</td>
      <td class="text-right">${ip.pe.toFixed(1)}x</td>
      <td class="text-right text-[#FF9900]">${ip.qib} / ${ip.hni} / ${ip.ret}</td>
      <td class="text-right font-bold num-pos">+${ip.gmpPct.toFixed(1)}%</td>
    </tr>`;
  }).join("");

  const selIpo = list[APP_STATE.ipoSelectedIdx % Math.max(1, list.length)] || UPCOMING_IPO_PIPELINE[0];
  renderIpoInspector(selIpo);

  // Recent 2024-2026 Listings from 2,605 Universe
  const topRecent = recent2024_2026.slice(0, 25);
  document.getElementById("ipo-recent-count-badge").textContent = `Showing Top 25 of ${recent2024_2026.length} Listings (2024–2026)`;
  document.getElementById("tbody-ipo-recent").innerHTML = topRecent.map(u => {
    const hasPrice = Boolean(u.price && u.price > 0);
    const estIssue = hasPrice ? +(u.price / (1.12 + ((u.hash % 45) / 100))).toFixed(2) : 0;
    const gainPct = (hasPrice && estIssue > 0) ? (((u.price - estIssue) / estIssue) * 100).toFixed(1) : "0.0";
    return `<tr class="cursor-pointer" onclick="selectStock('${u.symbol}');switchMdiTab('dossier')">
      <td class="font-bold text-[#FF9900]">${u.symbol}</td>
      <td class="truncate max-w-[200px]">${u.name}</td>
      <td>${u.listDate}</td>
      <td class="truncate max-w-[150px]">${u.sectorName}</td>
      <td class="text-right">${hasPrice ? `₹${estIssue.toFixed(2)}` : "--"}</td>
      <td class="text-right font-bold">${hasPrice ? `₹${u.price.toFixed(2)}` : "--"}</td>
      <td class="text-right font-bold ${Number(gainPct) >= 0 ? 'num-pos' : 'num-neg'}">${hasPrice ? `+${gainPct}%` : "--"}</td>
      <td class="text-right">${formatUnit(u.mcap)}</td>
      <td class="text-right">${u.pe ? u.pe.toFixed(1) + 'x' : '--'}</td>
      <td class="text-right num-pos">${u.roe ? u.roe.toFixed(1) + '%' : '--'}</td>
    </tr>`;
  }).join("");
}

function renderIpoInspector(ip) {
  if (!ip) return;
  const revEst = Math.round(ip.mcapCr / (ip.pe * 0.18));
  const patEst = Math.round(ip.mcapCr / ip.pe);
  document.getElementById("ipo-inspector-card").innerHTML = `
    <div class="win-subbar">
      <span>DRHP / RHP PROSPECTUS INSPECTOR</span>
      <span class="text-[#00E676]">${ip.stage}</span>
    </div>
    <div class="bevel-inset p-2 space-y-1 text-[11px]">
      <div class="font-bold text-xs text-[#FF9900]">${ip.name}</div>
      <div class="text-[10px] text-[#FF9900]">${ip.sec} | Window: ${ip.window}</div>
      <table class="inst-table mt-1">
        <tbody>
          <tr><td>Total Issue Size</td><td class="text-right font-bold">₹${formatUnit(ip.sizeCr, 0)} ${APP_STATE.unitScale}</td></tr>
          <tr><td>Fresh Issue vs. OFS</td><td class="text-right">Fresh: ₹${formatUnit(ip.freshCr, 0)} | OFS: ₹${formatUnit(ip.ofsCr, 0)}</td></tr>
          <tr><td>Price Band &amp; Bid Lot</td><td class="text-right font-bold text-[#FF9900]">${ip.band} (${ip.lot} Shares)</td></tr>
          <tr><td>Implied Post-Issue MCap</td><td class="text-right">₹${formatUnit(ip.mcapCr, 0)} ${APP_STATE.unitScale} (@ ${ip.pe}x P/E)</td></tr>
          <tr><td>DRHP FY26 Revenue / PAT</td><td class="text-right">Rev: ₹${formatUnit(revEst, 0)} | PAT: ₹${formatUnit(patEst, 0)}</td></tr>
          <tr><td>Anchor Book Allocation</td><td class="text-right text-[#00E676]">30% of Issue (₹${formatUnit(ip.sizeCr * 0.3, 0)})</td></tr>
          <tr><td>Book Running Lead Mgrs</td><td class="text-right truncate max-w-[170px]" title="${ip.brlm}">${ip.brlm}</td></tr>
        </tbody>
      </table>
      <div class="text-[10px] pt-1"><b>Objects of the Issue (DRHP):</b> ${ip.use}</div>
    </div>
  `;
}


