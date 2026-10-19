import { searchStocks, getStockBySymbol, getOrderBookDepth, getStockChart } from "../services/stockService.js";
import { getLivePrice, setLivePrice } from "../db/redis.js";

export function handleSearchStocks(req, res) {
  const { query, page, limit } = req.query;
  const result = searchStocks({ query, page, limit });
  res.json({ success: true, data: result });
}

export async function handleGetStock(req, res, next) {
  try {
    const { symbol } = req.params;
    const sym = symbol.toUpperCase();

    // 1. Check Upstash Redis Speed Layer (Live Cache)
    const cachedLive = await getLivePrice(sym);
    if (cachedLive) {
      return res.json({ 
        success: true, 
        source: "Upstash Redis Speed Layer (Cache Hit)",
        data: cachedLive 
      });
    }

    // 2. Cache Miss: Fetch from upstream stock service
    const stock = await getStockBySymbol(sym);
    if (stock) {
      // Overwrite transient snapshot in Redis for subsequent requests
      await setLivePrice(sym, stock);
    }

    res.json({ 
      success: true, 
      source: "Upstream Live Gateway (Populated Redis Cache)",
      data: stock 
    });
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
    const sym = symbol.toUpperCase();

    // Check Redis speed layer
    let stock = await getLivePrice(sym);
    let fromCache = true;

    if (!stock) {
      stock = await getStockBySymbol(sym);
      fromCache = false;
      if (stock) await setLivePrice(sym, stock);
    }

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
      source: fromCache ? "Upstash Redis Speed Layer (Live Hit)" : stock.source,
      status: "HTTP 200 OK - Live Gateway",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}
