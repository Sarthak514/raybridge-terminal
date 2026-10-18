# RayBridge Terminal Backend Service

A modular Node.js / Express backend service providing REST API capabilities for the RayBridge Institutional Terminal.

## Architecture

```text
backend/
├── src/
│   ├── config/          # Configuration & environment loader
│   ├── controllers/     # Route controllers (market, stock, filings)
│   ├── middleware/      # Logger, error handler, CORS
│   ├── routes/          # Express route definitions
│   ├── services/        # Business logic & data access
│   ├── app.js           # Express app setup
│   └── server.js        # Server entry point & graceful shutdown
├── tests/               # Backend API tests (node:test)
└── .env.example         # Environment template
```

## Quick Start

```bash
# Start backend server on port 8080
npm run start:backend

# Run backend API tests
npm run test:api
```

## Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check & system uptime |
| `GET` | `/api/v2/quote?symbol=... | Gateway quote for institutional terminal |
| `GET` | `/api/market/status` | Market session status (IST hours) |
| `GET` | `/api/market/pulse` | Key benchmark indices & commodities |
| `GET` | `/api/stocks` | Universal search & sector filter |
| `GET` | `/api/stocks/:symbol` | Company metrics, valuation & ratios |
| `GET` | `/api/stocks/:symbol/orderbook` | Institutional depth & bids/asks |
| `GET` | `/api/filings/:symbol` | SEBI Reg 30/33, MCA & XBRL filings |
| `POST` | `/api/filings/ingest` | Ingestion pipeline for corporate filings |
