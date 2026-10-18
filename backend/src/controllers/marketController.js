import { getMarketSessionStatus, getMarketIndices } from "../services/marketService.js";

export function handleGetMarketSession(req, res) {
  const session = getMarketSessionStatus();
  res.json({ success: true, data: session });
}

export async function handleGetMarketPulse(req, res, next) {
  try {
    const pulse = await getMarketIndices();
    res.json({ success: true, data: pulse });
  } catch (err) {
    next(err);
  }
}
