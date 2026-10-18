import { Router } from "express";
import { handleSearchStocks, handleGetStock, handleGetOrderBook, handleGetChart } from "../controllers/stockController.js";

const router = Router();
router.get("/", handleSearchStocks);
router.get("/:symbol", handleGetStock);
router.get("/:symbol/orderbook", handleGetOrderBook);
router.get("/:symbol/chart", handleGetChart);

export default router;
