import express from "express"
import authMiddleware from "../middleware/auth.js"
import { placeOrder, verifyOrder, userOrders, listOrders, updateStatus, updateOrderCodes, findOrderByCode, cancelOrder } from "../controllers/orderController.js"

const orderRouter = express.Router();

orderRouter.post("/place",authMiddleware,placeOrder);
orderRouter.post("/verify",verifyOrder);
orderRouter.post("/userorders",authMiddleware,userOrders);
orderRouter.get('/list',listOrders);
orderRouter.post("/status",updateStatus);
orderRouter.post("/update-codes",updateOrderCodes);
orderRouter.get("/find/:code",findOrderByCode);
orderRouter.post("/cancel",authMiddleware,cancelOrder);

export default orderRouter;