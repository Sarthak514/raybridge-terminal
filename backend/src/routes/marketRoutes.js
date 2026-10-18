import { Router } from "express";
import {
  handleGetMarketSession,
  handleGetMarketPulse,
  handleGetCommodities,
  handleStreamCommodities,
} from "../controllers/marketController.js";

const router = Router();
router.get("/status", handleGetMarketSession);
router.get("/pulse", handleGetMarketPulse);
router.get("/commodities", handleGetCommodities);
router.get("/commodities/stream", handleStreamCommodities);

export default router;
