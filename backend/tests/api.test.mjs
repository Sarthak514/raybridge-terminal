import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";

let server, baseUrl;

before(async () => {
  const app = createApp();
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.on("listening", r));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((r) => server.close(r));
});

async function apiGet(endpoint) {
  const res = await fetch(`${baseUrl}${endpoint}`);
  const data = await res.json();
  return { status: res.status, data };
}

async function apiPost(endpoint, body) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

test("GET /api/health returns status ok", async () => {
  const { status, data } = await apiGet("/api/health");
  assert.equal(status, 200);
  assert.equal(data.status, "ok");
  assert.equal(data.version, "19.0.0");
});

test("GET /api/market/pulse returns market indices", async () => {
  const { status, data } = await apiGet("/api/market/pulse");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.ok(data.data.indices.length >= 3);
  assert.ok(data.data.session.exchange.includes("NSE"));
});

test("GET /api/stocks returns paginated stock list", async () => {
  const { status, data } = await apiGet("/api/stocks?query=TCS");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.data.stocks[0].symbol, "TCS");
});

test("GET /api/stocks/:symbol returns details for known stock", async () => {
  const { status, data } = await apiGet("/api/stocks/RELIANCE");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.data.symbol, "RELIANCE");
  assert.ok(data.data.price > 0);
});

test("GET /api/v2/quote returns quote in gateway format", async () => {
  const { status, data } = await apiGet("/api/v2/quote?symbol=INFY");
  assert.equal(status, 200);
  assert.equal(data.symbol, "INFY");
  assert.ok(data.price > 0);
  assert.ok(data.status.includes("200 OK"));
});

test("GET /api/filings/:symbol returns statutory filings", async () => {
  const { status, data } = await apiGet("/api/filings/HDFCBANK");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.ok(data.data.filings.length >= 1);
});

test("POST /api/filings/ingest creates a new filing", async () => {
  const payload = {
    symbol: "TCS",
    title: "Q4 FY26 Board Resolution Outcome",
    category: "Corporate Announcement",
    regulation: "SEBI Reg 30",
  };
  const { status, data } = await apiPost("/api/filings/ingest", payload);
  assert.equal(status, 201);
  assert.equal(data.success, true);
  assert.equal(data.data.symbol, "TCS");
});
