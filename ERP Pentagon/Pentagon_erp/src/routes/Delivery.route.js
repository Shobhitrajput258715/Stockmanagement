import express from "express";

import {
  createDeliveryController,
  getDeliveriesController,
  getDeliveryByIdController,
  getDeliveryByShipmentIdController,
  updateDeliveryController,
  updateDeliveryStatusController,
  deleteDeliveryController,
} from "../controllers/Delivery.controller.js";

import {requireRoles,logisticsRoles} from "../middleware/logistics.middleware.js";
import authMiddleware from "../middleware/auth.middleware.js";

import {dispatchRoles} from "../services/workflow.service.js";
const router = express.Router();

router.post("/createDelivery", authMiddleware, requireRoles(dispatchRoles), createDeliveryController);
router.get("/fetchDeliveries", authMiddleware, requireRoles(logisticsRoles), getDeliveriesController);
router.get("/getDelivery/:id", authMiddleware, requireRoles(logisticsRoles), getDeliveryByIdController);
router.get("/getDeliveryByShipment/:shipmentId", authMiddleware, requireRoles(logisticsRoles), getDeliveryByShipmentIdController);
router.put("/updateDelivery/:id", authMiddleware, requireRoles(dispatchRoles), updateDeliveryController);
router.patch("/updateDeliveryStatus/:id", authMiddleware, requireRoles(dispatchRoles), updateDeliveryStatusController);
router.delete("/deleteDelivery/:id", authMiddleware, requireRoles(dispatchRoles), deleteDeliveryController);

export default router;
