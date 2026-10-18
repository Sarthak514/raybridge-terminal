import { Router } from "express";
import { handleSearchStocks, handleGetStock, handleGetOrderBook } from "../controllers/stockController.js";

const router = Router();
router.get("/", handleSearchStocks);
router.get("/:symbol", handleGetStock);
router.get("/:symbol/orderbook", handleGetOrderBook);

export default router;
