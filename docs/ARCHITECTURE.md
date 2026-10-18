# Architecture & Technical Design

RayBridge Terminal is designed as a full-stack, modular financial research workstation. It separates concerns into an independently-deployable **Frontend Client** and a high-performance **Backend Service**.

```text
               +------------------------------------------------+
               |        RayBridge Browser Workstation           |
               | (MDI Panes, Chart.js, Keyboard Command <GO>)   |
               +-----------------------+------------------------+
                                       |
                   +-------------------+-------------------+
                   | (fetch API)                           | (fallback / offline)
                   v                                       v
        +----------------------+                +---------------------+
        |  Backend REST API    |                | Embedded Datasets   |
        |  (Node.js / Express) |                | (equity-master.js,  |
        |  Port 8080           |                |  statutory engine)  |
        +----------------------+                +---------------------+
                   |
        +----------+----------+
        |  Controllers        |
        |  - Market Service   |
        |  - Stock Service    |
        |  - Filing Service   |
        +---------------------+
```

## 1. Backend Service (`backend/`)

- **Runtime:** Node.js (>=22) with Express.js.
- **REST API:**
  - Health checks & telemetry (`/api/health`)
  - Market pulse & trading hours (`/api/market/...`)
  - Stock search, valuation & depth (`/api/stocks/...`)
  - Institutional gateway quote (`/api/v2/quote`)
  - Statutory disclosures & ingestion pipeline (`/api/filings/...`)
- **Resilience:** Full CORS handling, standardized error middleware, and structured request logging.

## 2. Frontend Workstation (`frontend/`)

- **Zero-Build Requirement:** Can be loaded via HTTP or opened directly over `file://`.
- **Classic Script Architecture:** All scripts share a single lexical and global scope. Top-level functions hook into inline `onclick` handlers in the MDI markup.
- **Graceful Fallback:** When network requests to the backend fail or time out, the client automatically utilizes local verified data layers without throwing any unhandled exceptions.

## 3. Script Load Order Contract

Later files wrap or extend globals from earlier ones. This contract is locked by `scripts/load-order.lock.json` and verified with `npm run verify`.

| # | File | Responsibility |
| --- | --- | --- |
| 1 | `css/theme.css` | Typography, colour tokens, four workspace skins |
| 2 | `css/terminal.css` | Window chrome, tables, tabs, components |
| 3 | `js/data/equity-master.js` | `RAW_EQUITY_L_DATA`: 2,605 NSE equity listings |
| 4 | `js/core/financial-engine.js` | Chart.js defaults, financial engine & anchor data |
| 5 | `js/modules/f01-f08-renderers.js` | `APP_STATE`; renderers for F1-F8 |
| 6 | `js/modules/f09-f12-splc-supply-chain.js` | SPLC supply chain (F9), ANR/ERN, OMON, PORT |
| 7 | `js/core/event-handlers-init.js` | `switchMdiTab`, themes, presets, initialization |
| 8 | `js/modules/f13-f19-institutional-suite.js` | Fixed income, derivatives, quant risk (F13-F19) |
| 9 | `js/modules/f20-f24-enterprise-suite.js` | Enterprise suites (F20-F24) |
| 10 | `js/core/market-pulse-search.js` | Market pulse landing, trading hours, autocomplete |
| 11 | `js/core/institutional-upgrade-engine.js` | Order books, stepping & multi-API sync |
| 12 | `js/core/statutory-filings-tabs.js` | Statutory filings engine & Chrome-style tabs |
| 13 | `js/core/navigation-ux.js` | Back/forward history, commodity ticker, module filter |
| 14 | `js/core/taskbar-deepdive-studio.js` | Function tree & deep-dive chart studio |
| 15 | `js/core/statutory-ingestion-viewer.js` | Ingestion pipeline & statutory document viewer |
| 16 | `css/statutory-viewer.css` | Statutory unit pill styles |
| 17 | `js/core/statutory-unit-engine.js` | Per-stock statutory unit engine & fetcher |
| 18 | `css/v19-upgrade.css` | Sticky headers and compact v19 styles |
| 19 | `js/core/v19-engine.js` | v19 engine: header, accordion nav, year selector |
