import { getFilingsBySymbol, ingestFiling } from "../services/filingService.js";

export function handleGetFilings(req, res) {
  const { symbol } = req.params;
  const data = getFilingsBySymbol(symbol);
  res.json({ success: true, data });
}

export function handleIngestFiling(req, res) {
  if (!req.body || !req.body.symbol) {
    return res.status(400).json({ success: false, error: { message: "symbol is required" } });
  }
  const filing = ingestFiling(req.body);
  res.status(201).json({ success: true, message: "Filing ingested successfully", data: filing });
}
