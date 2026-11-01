import express from "express";
import cors from "cors";
import path from "node:path";
import { config } from "./config/index.js";
import apiRoutes from "./routes/api.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  // Basic middleware
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(requestLogger);

  // Mount API endpoints
  app.use("/api", apiRoutes);

  // Serve static frontend assets if enabled
  if (config.serveStatic) {
    app.use(express.static(config.frontendPath));
    const distPath = path.resolve(config.frontendPath, "../dist");
    app.use("/dist", express.static(distPath));
    app.get("/", (req, res) => {
      res.sendFile(path.join(config.frontendPath, "index.html"));
    });
  }

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
