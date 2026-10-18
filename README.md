# RayBridge Institutional Terminal

A full-stack, multi-desk research workstation for Indian markets: a Bloomberg/Capitaline-style terminal
with 29 modules covering equity research, quant/risk analytics, macro commodities, and statutory filings.

> **Version:** 19.0.0 &nbsp;|&nbsp; **Architecture:** Full-stack (Node.js/Express Backend + Vanilla Modular Frontend)

---

## Repository Structure

```text
raybridge-terminal/
├── backend/                  # REST API server, controllers, routes & services
│   ├── src/
│   │   ├── config/           # Environment & server config
│   │   ├── controllers/      # Market, Stock & Filing controllers
│   │   ├── middleware/       # Request logger & error handling
│   │   ├── routes/           # Express routes (/api/market, /api/stocks, /api/filings)
│   │   ├── services/         # Equities database, market indices & filings services
│   │   ├── app.js            # Express application factory
│   │   └── server.js         # Backend server entry point
│   ├── tests/                # Automated API test suite (node:test)
│   ├── .env.example          # Sample environment configuration
│   └── README.md             # Backend service documentation
├── frontend/                 # Client workstation (what runs in browser)
│   ├── index.html            # Main markup, command bar, 29 module panes & modals
│   ├── css/                  # Four selectable skins (Bloomberg, Capitaline, Prowess, Slate)
│   ├── js/
│   │   ├── core/             # Engines (financial, market pulse, statutory, navigation)
│   │   ├── data/             # 2,605 NSE equity listings & master data
│   │   └── modules/          # 29 Terminal module renderers (F1 to F28)
│   └── README.md             # Frontend documentation & load order contract
├── scripts/                  # Tooling (dev server, single-file bundle build, structure verifier)
│   ├── build.mjs             # Bundles the frontend into a single self-contained HTML file
│   ├── serve.mjs             # Zero-dependency static server for offline testing
│   ├── verify-structure.mjs  # Verifies asset references, syntax and script load order
│   └── load-order.lock.json  # Enforces strict script execution order contract
├── tests/                    # End-to-end tests
│   └── e2e/smoke.test.mjs    # Playwright browser smoke tests
├── docs/                     # Comprehensive architectural & API documentation
│   ├── ARCHITECTURE.md       # Technical runtime model & state architecture
│   ├── API.md                # REST API endpoints & payload schemas
│   ├── MODULES.md            # Catalog of all 29 modules (F1-F28)
│   ├── KNOWN_ISSUES.md       # Documented module behaviors
│   └── MIGRATION.md          # History of monolithic -> modular migration
└── .github/                  # CI/CD workflows, issue templates & Dependabot
```

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Full-Stack Application
```bash
npm start
```
This boots the Express backend server on `http://127.0.0.1:8080` and serves both the REST API endpoints and the frontend terminal interface.

### 3. Alternative Run Modes
| Command | What it does |
| --- | --- |
| `npm start` | Starts full-stack server (Backend API + Frontend UI on port 8080) |
| `npm run start:backend` | Starts the Express REST API server only |
| `npm run start:frontend` | Starts zero-dependency static frontend dev server on port 5173 |
| `npm run build` | Compiles frontend into a single offline file (`dist/raybridge-terminal.html`) |
| `npm run verify` | Verifies asset integrity, syntax, and script load order contract |
| `npm test` | Runs structural verification + backend REST API test suite |
| `npm run test:api` | Runs backend API unit tests |
| `npm run test:e2e` | Runs Playwright headless browser smoke tests |

---

## API Overview

The backend exposes full REST endpoints under `/api`:
- **`GET /api/health`**: Health check, version & uptime
- **`GET /api/v2/quote?symbol=RELIANCE`**: Institutional quote gateway
- **`GET /api/market/pulse`**: NIFTY 50, SENSEX, BANK NIFTY, INDIA VIX & commodities
- **`GET /api/market/status`**: Official NSE/BSE trading session status (IST)
- **`GET /api/stocks?query=TCS`**: Universal search across 2,605 NSE equities
- **`GET /api/stocks/:symbol`**: Fundamental ratios, valuation & financial metrics
- **`GET /api/stocks/:symbol/orderbook`**: Top 5 institutional bids/asks & depth
- **`GET /api/filings/:symbol`**: SEBI Reg 30/33, MCA Schedule III & XBRL filings
- **`POST /api/filings/ingest`**: Ingestion pipeline for statutory corporate actions

See [docs/API.md](docs/API.md) for detailed schemas and parameters.

---

## Architectural Principles

1. **Independent Frontend Deployability:** `frontend/index.html` can still be opened directly via `file://` or served by any static host. If the backend is unreachable, the frontend gracefully falls back to its embedded datasets without throwing or degrading.
2. **Strict Script Execution Order:** Frontend scripts share global state (`APP_STATE`). Script order is locked by `scripts/load-order.lock.json` and enforced by `npm run verify`.
3. **Enterprise Institutional Workstation:** 29 modular panes covering company dossiers, supply-chain graphs, options analytics, fixed income, quant backtesting, and statutory filings.

---

## License

Proprietary. All rights reserved. See [LICENSE](LICENSE).
