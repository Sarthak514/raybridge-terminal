import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

const app = createApp();

function doRequest(app, method, url, body = null) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      const headers = { "Content-Type": "application/json" };
      const opts = { method, headers };
      if (body) {
        opts.body = JSON.stringify(body);
      }

      fetch(`http://127.0.0.1:${port}${url}`, opts)
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          server.close(() => {
            resolve({ status: res.status, data: json });
          });
        })
        .catch((err) => {
          server.close(() => reject(err));
        });
    });
  });
}

test("GET /api/db/status returns active TimescaleDB hypertables and Upstash Redis speed layer", async () => {
  const res = await doRequest(app, "GET", "/api/db/status");
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  
  // Historical Engine
  const ts = res.data.timescaleDb;
  assert.equal(ts.status, "active");
  assert.equal(ts.connected, true);
  assert.equal(ts.hypertables, 3);
  assert.ok(ts.stocksCount >= 2605, `Expected >= 2605 stocks, got ${ts.stocksCount}`);
  assert.ok(ts.statementsCount >= 26000, `Expected >= 1000 statement records, got ${ts.statementsCount}`);
  assert.equal(ts.timeBucketSupported, true);

  // Speed Layer
  const rd = res.data.redisCache;
  assert.equal(rd.status, "active");
  assert.equal(rd.connected, true);
});

test("GET /api/db/stocks/APOLLO/snapshot returns unified TimescaleDB 10Y statements & Redis live tick", async () => {
  const res = await doRequest(app, "GET", "/api/db/stocks/APOLLO/snapshot");
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  
  const d = res.data.data;
  assert.equal(d.symbol, "APOLLO");
  assert.equal(d.layerStatus.historicalEngine, "TimescaleDB (Hypertable Hit)");
  assert.equal(d.layerStatus.speedLayer, "Upstash Redis (Live Cache Hit)");

  // 10-Year Statements
  assert.ok(Array.isArray(d.historicalStatements));
  assert.ok(d.historicalStatements.length >= 10, `Expected >= 10 statements, got ${d.historicalStatements.length}`);
  
  // Audited SPLC Counterparties
  assert.ok(d.splc !== null);
  assert.ok(d.splc.suppliers.length >= 5);
  assert.ok(d.splc.customers.length >= 4);

  // Validate real counterparties
  const custNames = d.splc.customers.map(c => c.counterparty_name || c.name);
  assert.ok(custNames.some(n => n.includes("DRDO")), "Must include DRDO");
  assert.ok(custNames.some(n => n.includes("Bharat Dynamics")), "Must include BDL");
});

test("GET /api/db/stocks/RELIANCE/rollups executes native time_bucket() aggregation", async () => {
  const res = await doRequest(app, "GET", "/api/db/stocks/RELIANCE/rollups?interval=1%20month");
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.symbol, "RELIANCE");
  assert.ok(Array.isArray(res.data.data));
  assert.ok(res.data.data.length > 0, "Should have time_bucket monthly rollups");

  const firstBucket = res.data.data[0];
  assert.ok(firstBucket.bucket_time, "Bucket time required");
  assert.ok(firstBucket.vwap_price > 0, "VWAP price required");
  assert.ok(firstBucket.bucket_high >= firstBucket.bucket_low, "High must be >= low");
});

test("POST /api/db/ingest/live writes to Upstash Redis speed layer and TimescaleDB hypertable", async () => {
  const testTick = {
    symbol: "TCS",
    price: 4125.50,
    change: 35.50,
    pctChange: 0.87,
    open: 4090.00,
    high: 4150.00,
    low: 4085.00,
    volume: 1250000
  };

  const postRes = await doRequest(app, "POST", "/api/db/ingest/live", testTick);
  assert.equal(postRes.status, 200);
  assert.equal(postRes.data.success, true);
  assert.equal(postRes.data.result.cachedInRedis, true);

  // Verify live retrieval
  const getRes = await doRequest(app, "GET", "/api/db/stocks/TCS/live");
  assert.equal(getRes.status, 200);
  assert.equal(getRes.data.data.price, 4125.50);
});


test("GET /api/db/stocks/20MICRONS/snapshot verifies universal 2,605 coverage in database", async () => {
  const res = await doRequest(app, "GET", "/api/db/stocks/20MICRONS/snapshot");
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  
  const d = res.data.data;
  assert.equal(d.symbol, "20MICRONS");
  assert.equal(d.layerStatus.historicalEngine, "TimescaleDB (Hypertable Hit)");
  assert.ok(Array.isArray(d.historicalStatements));
  assert.equal(d.historicalStatements.length, 10, "Every stock in universal registry must have 10-year statements");
});
