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

test("GET /api/market/commodities returns real-time commodity data", async () => {
  const { status, data } = await apiGet("/api/market/commodities");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.ok(data.data.crude, "Crude oil data should exist");
  assert.ok(data.data.gold, "Gold data should exist");
  assert.ok(data.data.usdinr, "USDINR data should exist");
});

test("GET /api/stocks returns official listings search", async () => {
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
});

test("GET /api/filings/:symbol/transcripts returns scraped concall transcripts", async () => {
  const { status, data } = await apiGet("/api/filings/TCS/transcripts?quarter=Q4FY26");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.data.symbol, "TCS");
  assert.ok(data.data.transcripts.length >= 1);
});

test("GET /api/filings/:symbol/announcements returns official announcements", async () => {
  const { status, data } = await apiGet("/api/filings/RELIANCE/announcements");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.ok(data.data.announcements.length >= 1);
});
