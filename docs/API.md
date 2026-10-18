# RayBridge Terminal REST API Documentation

The RayBridge backend provides real-time market data, institutional quotes, and statutory corporate filings for Indian markets.

**Base URL:** `http://127.0.0.1:8080/api`

---

## 1. System & Health

### `GET /api/health`
Returns gateway status, version, uptime, and active data providers.

**Response:**
```json
{
  "status": "ok",
  "service": "RayBridge Institutional Terminal Live API Gateway",
  "version": "19.0.0",
  "providers": ["NSE/BSE (Yahoo Finance Live)", "Upstox API v2"],
  "uptimeSeconds": 142,
  "timestamp": "2026-10-18T09:15:00.000Z"
}
```

---

## 2. Upstox API v2 Integration

### `GET /api/upstox/status`
Check Upstox connection status and credential availability.

### `POST /api/upstox/configure`
Set or update Upstox API key, secret, and access token.

**Request Body:**
```json
{
  "apiKey": "your_upstox_api_key",
  "apiSecret": "your_upstox_api_secret",
  "accessToken": "your_upstox_oauth_token"
}
```

### `GET /api/upstox/quote?symbol=RELIANCE`
Direct quote from Upstox API v2 (requires active access token).

---

## 3. Real-Time Market Intelligence

### `GET /api/market/status`
Returns the current Indian market session status according to IST trading hours (09:15 - 15:30 IST).

### `GET /api/market/pulse`
Returns live benchmark indices (NIFTY 50, SENSEX, BANK NIFTY, INDIA VIX) and macro commodities (Brent Crude, Gold, USD/INR).

---

## 4. Equities & Live Institutional Quotes

### `GET /api/stocks`
Search across the official 2,605 NSE equities database.
- `query` (string): Search ticker symbol, company name, or ISIN (e.g. `?query=TCS`)
- `page` (number): Page number (default: 1)
- `limit` (number): Results per page (default: 25)

### `GET /api/stocks/:symbol`
Returns real-time quote, market cap, P/E, 52-week high/low, and trading volume.

### `GET /api/stocks/:symbol/orderbook`
Fetch Level-2 institutional order book depth (top 5 bids/asks, order counts, and spread) dynamically calculated from the live LTP.

### `GET /api/stocks/:symbol/chart`
Fetch historical OHLCV candle data (parameters: `range=1mo`, `interval=1d`).

### `GET /api/v2/quote`
Gateway quote endpoint utilized by the terminal interface and status ribbon.

---

## 5. Statutory Filings & Ingestion Pipeline

### `GET /api/filings/:symbol`
Retrieve official statutory filings for a stock (SEBI Reg 30/33, MCA Schedule III, XBRL, Concalls).

### `POST /api/filings/ingest`
Ingest new corporate disclosures or XBRL financial reports.
