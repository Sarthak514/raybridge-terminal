import { Router } from "express";
import { getUpstoxStatus, configureUpstox, fetchUpstoxProfile, fetchUpstoxQuote } from "../services/upstoxService.js";

const router = Router();

router.get("/status", (req, res) => {
  res.json({ success: true, data: getUpstoxStatus() });
});

router.post("/configure", (req, res) => {
  const updatedStatus = configureUpstox(req.body || {});
  res.json({ success: true, message: "Upstox configuration updated", data: updatedStatus });
});

router.get("/profile", async (req, res) => {
  const profile = await fetchUpstoxProfile();
  if (!profile) {
    return res.status(401).json({ success: false, message: "Upstox not authenticated or access token invalid" });
  }
  res.json({ success: true, data: profile });
});

router.get("/quote", async (req, res) => {
  const symbol = req.query.symbol || "RELIANCE";
  const quote = await fetchUpstoxQuote(symbol);
  if (!quote) {
    return res.status(404).json({ success: false, message: "No quote from Upstox API or token not configured" });
  }
  res.json({ success: true, data: quote });
});

export default router;
