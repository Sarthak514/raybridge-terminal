import { Router } from "express";
import {
  handleGetFilings,
  handleGetTranscripts,
  handleGetAnnouncements,
  handleIngestFiling,
} from "../controllers/filingController.js";

const router = Router();
router.get("/:symbol", handleGetFilings);
router.get("/:symbol/transcripts", handleGetTranscripts);
router.get("/:symbol/announcements", handleGetAnnouncements);
router.post("/ingest", handleIngestFiling);

export default router;
