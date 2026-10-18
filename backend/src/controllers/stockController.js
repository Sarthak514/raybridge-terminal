import { searchStocks, getStockBySymbol, getOrderBookDepth } from "../services/stockService.js";

export function handleSearchStocks(req, res) {
  const { query, sector, page, limit } = req.query;
  const result = searchStocks({ query, sector, page, limit });
  res.json({ success: true, data: result });
}

export function handleGetStock(req, res) {
  const { symbol } = req.params;
  const stock = getStockBySymbol(symbol);
  if (!stock) {
    return res.status(404).json({ success: false, error: { message: "Stock not found" } });
  }
  res.json({ success: true, data: stock });
}

export function handleGetOrderBook(req, res) {
  const { symbol } = req.params;
  const orderBook = getOrderBookDepth(symbol);
  res.json({ success: true, data: orderBook });
}

/**
 * Direct Gateway Quote endpoint - matches APP_STATE.backendGatewayUrl
 * GET /api/v2/quote?symbol=RELIANCE
 */
export function handleGatewayQuote(req, res) {
  const symbol = req.query.symbol || req.query.sym || "RELIANCE";
  const stock = getStockBySymbol(symbol);
  res.json({
    symbol: stock.symbol,
    name: stock.name,
    price: stock.price,
    change: stock.change,
    pctChange: stock.pctChange,
    salesCr: stock.salesCr,
    orderBookCr: stock.orderBookCr,
    pe: stock.pe,
    mcapCr: stock.mcapCr,
    status: "HTTP 200 OK - RayBridge Gateway",
    timestamp: new Date().toISOString(),
  });
}
