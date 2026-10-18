import { searchStocks, getStockBySymbol, getOrderBookDepth, getStockChart } from "../services/stockService.js";

export function handleSearchStocks(req, res) {
  const { query, page, limit } = req.query;
  const result = searchStocks({ query, page, limit });
  res.json({ success: true, data: result });
}

export async function handleGetStock(req, res, next) {
  try {
    const { symbol } = req.params;
    const stock = await getStockBySymbol(symbol);
    res.json({ success: true, data: stock });
  } catch (err) {
    next(err);
  }
}

export async function handleGetOrderBook(req, res, next) {
  try {
    const { symbol } = req.params;
    const orderBook = await getOrderBookDepth(symbol);
    res.json({ success: true, data: orderBook });
  } catch (err) {
    next(err);
  }
}

export async function handleGetChart(req, res, next) {
  try {
    const { symbol } = req.params;
    const { range, interval } = req.query;
    const candles = await getStockChart(symbol, range, interval);
    res.json({ success: true, symbol, count: candles.length, candles });
  } catch (err) {
    next(err);
  }
}

export async function handleGatewayQuote(req, res, next) {
  try {
    const symbol = req.query.symbol || req.query.sym || "RELIANCE";
    const stock = await getStockBySymbol(symbol);
    res.json({
      symbol: stock.symbol,
      name: stock.name,
      price: stock.price,
      change: stock.change,
      pctChange: stock.pctChange,
      prevClose: stock.prevClose,
      open: stock.open,
      high: stock.high,
      low: stock.low,
      volume: stock.volume,
      mcapCr: stock.mcapCr,
      pe: stock.pe,
      isLive: stock.isLive,
      source: stock.source,
      status: "HTTP 200 OK - Live Gateway",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}
