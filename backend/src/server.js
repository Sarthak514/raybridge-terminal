#!/usr/bin/env node
import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { checkTimescaleHealth } from "./db/timescale.js";
import { checkRedisHealth } from "./db/redis.js";
import { seedAllData } from "./db/seeder.js";

const app = createApp();

const server = app.listen(config.port, config.host, async () => {
  console.log("=".repeat(65));
  console.log("  RAYBRIDGE INSTITUTIONAL TERMINAL - BACKEND SERVER v19.0");
  console.log("=".repeat(65));
  console.log(`  * HTTP Server:     http://${config.host}:${config.port}`);
  console.log(`  * API Health:      http://${config.host}:${config.port}/api/health`);
  console.log(`  * Database Status: http://${config.host}:${config.port}/api/db/status`);
  console.log(`  * Stock Snapshot:  http://${config.host}:${config.port}/api/db/stocks/RELIANCE/snapshot`);
  console.log(`  * Market Pulse:    http://${config.host}:${config.port}/api/market/pulse`);
  console.log(`  * Stock Search:    http://${config.host}:${config.port}/api/stocks?query=TCS`);
  console.log(`  * Frontend App:    http://${config.host}:${config.port}/`);
  console.log("=".repeat(65));

  // Verify and auto-seed database on initial boot if empty
  try {
    const tsHealth = await checkTimescaleHealth();
    const rdHealth = await checkRedisHealth();
    console.log(`  * Core Engine:     ${tsHealth.engine || tsHealth.mode} (${tsHealth.stocksCount || 0} stocks, ${tsHealth.statementsCount || 0} statements)`);
    console.log(`  * Speed Layer:     ${rdHealth.provider}`);

    if (tsHealth.stocksCount === 0) {
      console.log("  * Database empty. Auto-running inbound worker master seeder...");
      await seedAllData({ silent: true });
    }
  } catch (err) {
    console.warn("  * Notice on database initialization:", err.message);
  }
  console.log("=".repeat(65));
});

function gracefulShutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down RayBridge backend gracefully...`);
  server.close(() => {
    console.log("HTTP server closed.");
    process.exit(0);
  });
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

export default server;
