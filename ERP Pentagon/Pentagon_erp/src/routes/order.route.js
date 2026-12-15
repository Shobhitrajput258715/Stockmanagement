import {requireRoles,sharedOrderRoles} from "../middleware/logistics.middleware.js";
import express, { Router } from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import {
  createOrderController,
  getOrdersController,
  updateOrderController,
  searchOrdersController,
  deleteOrderController,
} from "../controllers/order.controller.js";

import {salesRoles} from "../services/workflow.service.js";
const router = express.Router();

router.post("/orderCreate", authMiddleware, requireRoles(salesRoles), createOrderController);

router.get("/fetchOrders", authMiddleware, requireRoles(sharedOrderRoles), getOrdersController);

router.patch("/updateOrder/:id", authMiddleware, requireRoles(salesRoles), updateOrderController);

router.get("/searchOrders", authMiddleware, requireRoles(sharedOrderRoles), searchOrdersController);

router.delete("/deleteOrder/:id", authMiddleware, requireRoles(salesRoles), deleteOrderController);

export default router;
