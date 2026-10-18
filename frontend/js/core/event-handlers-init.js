// PART 3B: EVENT HANDLERS, ZERO-SLIDER DIRECT PRESETS, INTERACTIVE SPLC NODE SELECTION & INITIALIZATION

function exportTableToCsv(tableId, filename) {
  const tbl = document.getElementById(tableId);
  if (!tbl) return;
  const rows = Array.from(tbl.querySelectorAll("tr"));
  const csvLines = rows.map(tr => {
    const cells = Array.from(tr.querySelectorAll("th, td"));
    return cells.map(c => `"${c.innerText.replace(/"/g, '""').trim()}"`).join(",");
  });
  downloadCsvBlob(csvLines.join("\n"), filename);
  showToast("CSV Export Complete", `Saved ${filename} (${rows.length} rows).`);
}

function downloadCsvBlob(csvText, filename) {
  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function copyActiveGridToClipboard() {
  let targetId = "tbl-exec-summary";
  if (APP_STATE.activeTab === "financials") targetId = "tbl-financial-statement";
  else if (APP_STATE.activeTab === "ratios") targetId = "tbl-ratios-10y";
  else if (APP_STATE.activeTab === "shareholding") targetId = "tbl-shareholding";
  else if (APP_STATE.activeTab === "peers") targetId = "tbl-peer-comparison";
  else if (APP_STATE.activeTab === "screener") targetId = "tbl-screener-results";
  else if (APP_STATE.activeTab === "omon") targetId = "tbl-omon-chain";
  else if (APP_STATE.activeTab === "port") targetId = "tbl-port-corr";

  const tbl = document.getElementById(targetId);
  if (!tbl) return;
  const tsv = Array.from(tbl.querySelectorAll("tr")).map(tr =>
    Array.from(tr.querySelectorAll("th, td")).map(c => c.innerText.trim()).join("\t")
  ).join("\n");

  try {
    const ta = document.createElement("textarea");
    ta.value = tsv;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast("Copied to Clipboard", `Copied ${targetId} in Tab-Delimited format for Excel/Spreadsheet paste.`);
  } catch (e) {
    showToast("Clipboard Notice", "Could not copy table automatically.");
  }
}

function applyPresetScreen(preset) {
  APP_STATE.screenerSeries = "ALL";
  APP_STATE.screenerSector = "ALL";
  APP_STATE.screenerGroup = "ALL";
  document.querySelectorAll(".preset-screen-btn").forEach(b => {
    b.classList.toggle("active", b.getAttribute("data-preset") === preset);
  });
  if (preset === "COMPOUNDERS") {
    APP_STATE.screenerSeries = "EQ";
    APP_STATE.screenerRules = [
      { field: "roe", label: "ROE (%)", op: ">=", val: 18 },
      { field: "salesCagr5y", label: "5Y Sales CAGR (%)", op: ">=", val: 14 },
      { field: "de", label: "Debt / Equity (x)", op: "<=", val: 0.5 }
    ];
  } else if (preset === "DEEP_VALUE") {
    APP_STATE.screenerSeries = "EQ";
    APP_STATE.screenerRules = [
      { field: "pbv", label: "P/BV Multiple (x)", op: "<=", val: 1.5 },
      { field: "pe", label: "P/E Multiple (x)", op: "<=", val: 15 },
      { field: "roe", label: "ROE (%)", op: ">=", val: 12 }
    ];
  } else if (preset === "ZERO_DEBT") {
    APP_STATE.screenerRules = [
      { field: "de", label: "Debt / Equity (x)", op: "==", val: 0 },
      { field: "roe", label: "ROE (%)", op: ">=", val: 15 }
    ];
  } else if (preset === "HIGH_PIOTROSKI") {
    APP_STATE.screenerRules = [
      { field: "fScore", label: "Piotroski F-Score (0-9)", op: ">=", val: 8 },
      { field: "zScore", label: "Altman Z-Score", op: ">=", val: 3.0 }
    ];
  } else if (preset === "RECENT_IPO") {
    APP_STATE.screenerRules = [
      { field: "listYear", label: "Listing Year (YYYY)", op: ">=", val: 2024 }
    ];
  } else if (preset === "PSU_GEMS") {
    APP_STATE.screenerGroup = "Central / State PSU";
    APP_STATE.screenerRules = [
      { field: "roe", label: "ROE (%)", op: ">=", val: 12 },
      { field: "pe", label: "P/E Multiple (x)", op: "<=", val: 28 }
    ];
  } else if (preset === "TURNAROUND_BE") {
    APP_STATE.screenerSeries = "BE";
    APP_STATE.screenerRules = [
      { field: "opm", label: "Operating Margin OPM (%)", op: ">=", val: 12 }
    ];
  } else if (preset === "GARP") {
    APP_STATE.screenerSeries = "EQ";
    APP_STATE.screenerRules = [
      { field: "roe", label: "ROE (%)", op: ">=", val: 18 },
      { field: "pe", label: "P/E Multiple (x)", op: "<=", val: 25 },
      { field: "salesCagr5y", label: "5Y Sales CAGR (%)", op: ">=", val: 12 }
    ];
  } else if (preset === "MNC_GEMS") {
    APP_STATE.screenerGroup = "MNC / Foreign Promoter";
    APP_STATE.screenerRules = [
      { field: "roe", label: "ROE (%)", op: ">=", val: 16 },
      { field: "de", label: "Debt / Equity (x)", op: "<=", val: 0.25 }
    ];
  } else {
    APP_STATE.screenerRules = [];
  }

  document.getElementById("scr-series-filter").value = APP_STATE.screenerSeries;
  document.getElementById("scr-sector-filter").value = APP_STATE.screenerSector;
  executeProwessScreener();
}

function switchMdiTab(tabName) {
  APP_STATE.activeTab = tabName;
  const targetBtn = document.querySelector(`#mdi-tab-bar .mdi-tab[data-tab="${tabName}"]`);
  const targetGrp = targetBtn ? targetBtn.getAttribute("data-deck-grp") : "EQUITY";

  // Keep single-row uncluttered tab bar by auto-activating the desk of the selected tab (unless ALL is active)
  const currentDeckBtn = document.querySelector(".deck-filter-btn.active");
  const currentDeck = currentDeckBtn ? currentDeckBtn.getAttribute("data-deck") : "EQUITY";
  if (currentDeck !== "ALL" && targetGrp && targetGrp !== "HOME" && targetGrp !== currentDeck) {
    document.querySelectorAll(".deck-filter-btn").forEach(b => b.classList.toggle("active", b.getAttribute("data-deck") === targetGrp));
    document.querySelectorAll("#mdi-tab-bar .mdi-tab").forEach(tb => {
      const g = tb.getAttribute("data-deck-grp");
      tb.classList.toggle("hidden", g !== "HOME" && g !== targetGrp);
    });
  }

  document.querySelectorAll("#mdi-tab-bar .mdi-tab").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
  });
  document.querySelectorAll("#mdi-content-area .tab-pane").forEach(pane => {
    pane.classList.toggle("hidden", pane.id !== `tab-${tabName}`);
  });

  // Smart Canvas Management: Hide stock-specific banners when on broad market tab so dashboard gets 100% full screen
  const stockBanner = document.getElementById("active-stock-banner");
  const ondemandBanner = document.getElementById("ondemand-stock-facts-banner");
  const isMarketView = (tabName === "market" || tabName === "screener");
  if (stockBanner) stockBanner.classList.toggle("hidden", isMarketView && !APP_STATE.forceShowActiveStockBanner);
  if (ondemandBanner) ondemandBanner.classList.toggle("hidden", isMarketView && !APP_STATE.forceShowActiveStockBanner);

  const bc = document.getElementById("active-module-breadcrumb");
  if (bc && targetBtn) {
    const sSym = APP_STATE.activeStock ? `${APP_STATE.activeStock.symbol} (${APP_STATE.activeStock.name})` : "NSE/BSE";
    bc.textContent = tabName === "market"
      ? "Active View: [HOME] NIFTY 50 & BSE SENSEX MARKET PULSE"
      : `Active: ${sSym} — ${targetBtn.textContent}`;
  }
  renderActiveModule();
  if (typeof renderFunctionTreeSidebar === "function") {
    renderFunctionTreeSidebar();
  }
}

function getTodayFormattedDate() {
  const now = new Date();
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const dd = String(now.getDate()).padStart(2, "0");
  const mmm = months[now.getMonth()];
  const yyyy = now.getFullYear();
  return `${dd}-${mmm}-${yyyy}`;
}

function startLiveTickStream() {
  if (APP_STATE.tickTimer) clearInterval(APP_STATE.tickTimer);
  const speedSel = document.getElementById("sel-tick-speed");
  const intervalMs = speedSel ? (parseInt(speedSel.value, 10) || 1000) : 1000;

  updateMarketSessionUI();

  APP_STATE.tickTimer = setInterval(() => {
    const sess = checkIndianMarketSession();
    APP_STATE.isMarketOpen = sess.isOpen;
    const now = new Date();
    const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
    const istNow = new Date(utcMs + (5.5 * 3600000));
    const timeStr = istNow.toTimeString().slice(0, 8);
    const clk = document.getElementById("header-clock");
    if (clk) clk.textContent = `IST ${timeStr}`;

    // Strictly lock all stock & index prices when Indian market is closed unless user explicitly toggles After-Hours Simulation
    if (!APP_STATE.isMarketOpen && !APP_STATE.simTicksActive) {
      document.getElementById("status-tick-counter").textContent = "Session: CLOSED (15:30 IST Close Locked)";
      return;
    }

    if (!APP_STATE.activeStock) return;
    APP_STATE.tickCount++;
    document.getElementById("status-tick-counter").textContent = `Ticks: ${APP_STATE.tickCount.toLocaleString("en-IN")} (${intervalMs}ms)`;

    const s = APP_STATE.activeStock;
    const deltaPct = (((APP_STATE.tickCount * 17 + s.hash) % 11) - 5) * 0.00025;
    s.price = Math.max(1.0, +(s.price * (1 + deltaPct)).toFixed(2));
    s.chgAbs = +(s.price - s.prevClose).toFixed(2);
    s.chgPct = +((s.chgAbs / Math.max(0.1, s.prevClose)) * 100).toFixed(2);

    const jNifty = (((APP_STATE.tickCount * 13) % 9) - 4) * 0.45;
    const niftyVal = (23146.15 + jNifty).toFixed(2);
    const sensexVal = (74729.27 + jNifty * 3.2).toFixed(2);
    const bankVal = (55844.00 + jNifty * 1.8).toFixed(2);
    const vixVal = (14.06 - jNifty * 0.01).toFixed(2);
    const idxN = document.getElementById("idx-nifty");
    if (idxN) idxN.textContent = Number(niftyVal).toLocaleString("en-IN", { minimumFractionDigits: 2 });
    const idxS = document.getElementById("idx-sensex");
    if (idxS) idxS.textContent = Number(sensexVal).toLocaleString("en-IN", { minimumFractionDigits: 2 });
    const idxB = document.getElementById("idx-bank");
    if (idxB) idxB.textContent = Number(bankVal).toLocaleString("en-IN", { minimumFractionDigits: 2 });
    const idxV = document.getElementById("idx-vix");
    if (idxV) idxV.textContent = vixVal;

    updateLiveHeaderPrice(s);
    if (APP_STATE.activeTab === "dossier") {
      renderOrderBook(s);
      renderTradeTape(s);
    } else if (APP_STATE.activeTab === "gmm") {
      renderGmmTab();
    } else if (APP_STATE.activeTab === "gprsi" && APP_STATE.tickCount % 3 === 0) {
      renderGpRsiTab();
    }
  }, intervalMs);
}

function setWorkspaceTheme(themeName) {
  document.body.classList.remove("theme-capitaline", "theme-prowess", "theme-dark");
  if (themeName === "capitaline") document.body.classList.add("theme-capitaline");
  else if (themeName === "prowess") document.body.classList.add("theme-prowess");
  else if (themeName === "dark") document.body.classList.add("theme-dark");
  document.getElementById("sel-ui-theme").value = themeName;
}


