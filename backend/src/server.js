#!/usr/bin/env node
import { createApp } from "./app.js";
import { config } from "./config/index.js";

const app = createApp();

const server = app.listen(config.port, config.host, () => {
  console.log("=".repeat(65));
  console.log("  RAYBRIDGE INSTITUTIONAL TERMINAL - BACKEND SERVER v19.0");
  console.log("=".repeat(65));
  console.log(`  * HTTP Server:     http://${config.host}:${config.port}`);
  console.log(`  * API Health:      http://${config.host}:${config.port}/api/health`);
  console.log(`  * Gateway Quote:   http://${config.host}:${config.port}/api/v2/quote?symbol=RELIANCE`);
  console.log(`  * Market Pulse:    http://${config.host}:${config.port}/api/market/pulse`);
  console.log(`  * Stock Search:    http://${config.host}:${config.port}/api/stocks?query=TCS`);
  console.log(`  * Frontend App:    http://${config.host}:${config.port}/`);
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
