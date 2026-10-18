import { getFilingsBySymbol, ingestFiling } from "../services/filingService.js";
import { fetchEarningsTranscripts, fetchLiveAnnouncements } from "../services/filingScraperService.js";

export function handleGetFilings(req, res) {
  const { symbol } = req.params;
  const data = getFilingsBySymbol(symbol);
  res.json({ success: true, data });
}

export async function handleGetTranscripts(req, res, next) {
  try {
    const { symbol } = req.params;
    const { quarter, year } = req.query;
    const data = await fetchEarningsTranscripts(symbol, quarter, year);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function handleGetAnnouncements(req, res, next) {
  try {
    const { symbol } = req.params;
    const data = await fetchLiveAnnouncements(symbol);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export function handleIngestFiling(req, res) {
  if (!req.body || !req.body.symbol) {
    return res.status(400).json({ success: false, error: { message: "symbol is required" } });
  }
  const filing = ingestFiling(req.body);
  res.status(201).json({ success: true, message: "Filing ingested successfully", data: filing });
}
