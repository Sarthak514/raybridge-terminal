import { Router } from "express";
import { handleGetFilings, handleIngestFiling } from "../controllers/filingController.js";

const router = Router();
router.get("/:symbol", handleGetFilings);
router.post("/ingest", handleIngestFiling);

export default router;
