import { getMarketSessionStatus, getMarketIndices } from "../services/marketService.js";

export function handleGetMarketSession(req, res) {
  const session = getMarketSessionStatus();
  res.json({ success: true, data: session });
}

export function handleGetMarketPulse(req, res) {
  const pulse = getMarketIndices();
  res.json({ success: true, data: pulse });
}
