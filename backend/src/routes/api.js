import { Router } from "express";
import marketRoutes from "./marketRoutes.js";
import stockRoutes from "./stockRoutes.js";
import filingRoutes from "./filingRoutes.js";
import { handleGatewayQuote } from "../controllers/stockController.js";

const router = Router();

// Health check endpoint
router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "RayBridge Institutional Terminal API",
    version: "19.0.0",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Gateway quote endpoint (for seamless integration with APP_STATE.backendGatewayUrl)
router.get("/v2/quote", handleGatewayQuote);

// Sub-routes
router.use("/market", marketRoutes);
router.use("/stocks", stockRoutes);
router.use("/filings", filingRoutes);

export default router;
