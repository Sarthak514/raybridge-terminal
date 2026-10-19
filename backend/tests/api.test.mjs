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

test("GET /api/health returns status ok with live providers and db architecture", async () => {
  const { status, data } = await apiGet("/api/health");
  assert.equal(status, 200);
  assert.equal(data.status, "ok");
  assert.ok(data.providers.length >= 2);
  assert.ok(data.databaseArchitecture, "Should report database architecture");
  assert.ok(data.timescale, "Should report TimescaleDB health");
  assert.ok(data.redis, "Should report Redis health");
});

test("GET /api/db/status returns dual-tier storage diagnostics", async () => {
  const { status, data } = await apiGet("/api/db/status");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.ok(data.architecture.historicalEngine.includes("TimescaleDB"));
  assert.ok(data.architecture.speedLayer.includes("Upstash Redis"));
  assert.ok(data.timescaleDb);
  assert.ok(data.redisCache);
});

test("GET /api/db/stocks/RELIANCE/live pulls real-time tick from speed layer", async () => {
  const { status, data } = await apiGet("/api/db/stocks/RELIANCE/live");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.symbol, "RELIANCE");
  assert.ok(data.data.price > 0, "Price should be positive");
});

test("GET /api/db/stocks/RELIANCE/snapshot returns unified live tick and historical layout", async () => {
  const { status, data } = await apiGet("/api/db/stocks/RELIANCE/snapshot");
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.data.symbol, "RELIANCE");
  assert.ok(data.data.layerStatus, "Should report layer status");
  assert.ok(data.data.liveTick, "Should have live tick");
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

test("GET /api/stocks/:symbol fetches real market quote with speed layer caching", async () => {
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
