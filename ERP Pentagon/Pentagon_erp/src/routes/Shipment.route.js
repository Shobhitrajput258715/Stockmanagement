import express from "express"

import {
  createShipmentController,
  getAllShipmentsController,
  getShipmentByIdController,
  updateShipmentController,
  deleteShipmentController,
} from "../controllers/Shipment.controller.js";
import {requireRoles,logisticsRoles} from "../middleware/logistics.middleware.js";
import authMiddleware from "../middleware/auth.middleware.js";

import {dispatchRoles} from "../services/workflow.service.js";
const router = express.Router();

router.post("/createshipment", authMiddleware, requireRoles(dispatchRoles), createShipmentController);
router.get("/fetchallshipment", authMiddleware, requireRoles(logisticsRoles), getAllShipmentsController);
router.get("/fetchshipment/:id", authMiddleware, requireRoles(logisticsRoles), getShipmentByIdController);
router.patch("/updateshipment/:id", authMiddleware, requireRoles(dispatchRoles), updateShipmentController);
router.delete("/deleteshipment/:id", authMiddleware, requireRoles(dispatchRoles), deleteShipmentController);

export default router;
