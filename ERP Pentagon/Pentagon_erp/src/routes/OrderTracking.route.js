import {requireRoles,sharedOrderRoles} from "../middleware/logistics.middleware.js";
import express from "express";

import {
  createOrderTrackingController,
  getOrderTrackingsController,
  getOrderTrackingByIdController,
  updateOrderTrackingController,
  deleteOrderTrackingController,
} from "../controllers/OrderTracking.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/createOrderTracking", authMiddleware, requireRoles(sharedOrderRoles), createOrderTrackingController);
router.get("/fetchOrderTrackings", authMiddleware, requireRoles(sharedOrderRoles), getOrderTrackingsController);
router.get("/getOrderTracking/:id", authMiddleware, requireRoles(sharedOrderRoles), getOrderTrackingByIdController);
router.put("/updateOrderTracking/:id", authMiddleware, requireRoles(sharedOrderRoles), updateOrderTrackingController);
router.delete("/deleteOrderTracking/:id", authMiddleware, requireRoles(sharedOrderRoles), deleteOrderTrackingController);

export default router;