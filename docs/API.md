# RayBridge Terminal REST API Documentation

The RayBridge backend provides high-performance REST endpoints for Indian equities, market indices, macro data, and statutory filings.

**Base URL:** `http://127.0.0.1:8080/api`

---

## 1. System & Health

### `GET /api/health`
Returns service status, version, and server uptime.

**Response:**
```json
{
  "status": "ok",
  "service": "RayBridge Institutional Terminal API",
  "version": "19.0.0",
  "uptimeSeconds": 124,
  "timestamp": "2026-10-18T09:00:00.000Z"
}
```

---

## 2. Market Intelligence & Indices

### `GET /api/market/status`
Returns the current Indian market session status according to IST trading hours.

### `GET /api/market/pulse`
Returns benchmark indices (NIFTY 50, SENSEX, BANK NIFTY, INDIA VIX) and key macro commodities (Brent, Gold, Silver, USD/INR).

---

## 3. Equities & Institutional Quotes

### `GET /api/stocks`
Search and filter stocks across NSE/BSE.

**Query Parameters:**
- `query` (string): Search ticker symbol, company name, or ISIN (e.g. `?query=TCS`)
- `sector` (string): Filter by sector
- `page` (number): Page number (default: 1)
- `limit` (number): Results per page (default: 20)

### `GET /api/stocks/:symbol`
Retrieve complete financial and valuation profile for a given ticker.

### `GET /api/stocks/:symbol/orderbook`
Fetch Level-2 institutional order book depth (top 5 bids/asks, order counts, spread).

### `GET /api/v2/quote`
Institutional gateway quote endpoint integrated with the terminal status bar.

---

## 4. Statutory Filings & Ingestion Pipeline

### `GET /api/filings/:symbol`
Retrieve verified statutory filings for a stock (SEBI Reg 30/33, MCA Schedule III, XBRL, Concalls).

### `POST /api/filings/ingest`
Ingest new corporate disclosures or XBRL financial reports.

**Request Body:**
```json
{
  "symbol": "RELIANCE",
  "title": "Audited Q4 Financial Results",
  "category": "Financial Results",
  "regulation": "SEBI Reg 33",
  "filingDate": "2026-04-18",
  "xbrlAvailable": true,
  "source": "NSE NEAPS",
  "pdfUrl": "https://www.nseindia.com"
}
```
