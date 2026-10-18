import test, { before, after } from "node:test";
import assert from "node:assert/strict";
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

test("GET /api/health returns status ok with live providers", async () => {
  const { status, data } = await apiGet("/api/health");
  assert.equal(status, 200);
  assert.equal(data.status, "ok");
  assert.ok(data.providers.length >= 2);
});

test("GET /api/upstox/status returns Upstox integration status", async () => {
  const { status, data } = await apiGet("/api/upstox/status");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.data.apiVersion, "v2");
});

test("GET /api/stocks returns 2,605 official listings search", async () => {
  const { status, data } = await apiGet("/api/stocks?query=TCS");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.data.stocks[0].symbol, "TCS");
  assert.equal(data.data.stocks[0].isin, "INE467B01029");
});

test("GET /api/stocks/:symbol fetches real market quote", async () => {
  const { status, data } = await apiGet("/api/stocks/RELIANCE");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.data.symbol, "RELIANCE");
  assert.ok(data.data.price > 0, "Price should be greater than 0");
  assert.ok(data.data.isLive, "Quote should be live");
});

test("GET /api/v2/quote returns quote in live gateway format", async () => {
  const { status, data } = await apiGet("/api/v2/quote?symbol=INFY");
  assert.equal(status, 200);
  assert.equal(data.symbol, "INFY");
  assert.ok(data.price > 0);
  assert.ok(data.status.includes("200 OK"));
});

test("GET /api/market/pulse returns market session and indices", async () => {
  const { status, data } = await apiGet("/api/market/pulse");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.ok(data.data.session.exchange.includes("NSE"));
});

test("GET /api/filings/:symbol returns official statutory filings", async () => {
  const { status, data } = await apiGet("/api/filings/HDFCBANK");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.ok(data.data.filings.length >= 1);
});
