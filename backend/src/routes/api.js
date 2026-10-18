import { Router } from "express";
import marketRoutes from "./marketRoutes.js";
import stockRoutes from "./stockRoutes.js";
import filingRoutes from "./filingRoutes.js";
import upstoxRoutes from "./upstoxRoutes.js";
import { handleGatewayQuote } from "../controllers/stockController.js";

const router = Router();

// Health check endpoint
router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "RayBridge Institutional Terminal Live API Gateway",
    version: "19.0.0",
    providers: ["NSE/BSE (Yahoo Finance Live)", "Upstox API v2"],
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Gateway quote endpoint
router.get("/v2/quote", handleGatewayQuote);

// Mount Sub-routes
router.use("/market", marketRoutes);
router.use("/stocks", stockRoutes);
router.use("/filings", filingRoutes);
router.use("/upstox", upstoxRoutes);

export default router;
