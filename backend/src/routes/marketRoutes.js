import { Router } from "express";
import { handleGetMarketSession, handleGetMarketPulse } from "../controllers/marketController.js";

const router = Router();
router.get("/status", handleGetMarketSession);
router.get("/pulse", handleGetMarketPulse);

export default router;
