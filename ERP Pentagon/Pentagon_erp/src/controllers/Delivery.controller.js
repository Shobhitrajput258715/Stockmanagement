import {idSchema} from "../validators/logistics.validator.js";
import { createDeliveryValidator, updateDeliveryValidator, deliveryStatusValidator } from "../validators/Delivery.validator.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { STATUS_CODE } from "../constants/status.code.js";

import * as deliveryService from "../services/Delivery.service.js";

const createDeliveryController = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.createDelivery(createDeliveryValidator.parse(req.body), req.user.id);

  return res.status(STATUS_CODE.CREATED).json({
    success: true,
    message: "Delivery created successfully",
    data: delivery,
  });
});

const getDeliveriesController = asyncHandler(async (req, res) => {
  const deliveries = await deliveryService.getDeliveries();

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Deliveries fetched successfully",
    data: deliveries,
  });
});

const getDeliveryByIdController = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.getDeliveryById(idSchema.parse(req.params.id));

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Delivery fetched successfully",
    data: delivery,
  });
});

const getDeliveryByShipmentIdController = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.getDeliveryByShipmentId(
    idSchema.parse(req.params.shipmentId)
  );

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Delivery fetched successfully",
    data: delivery,
  });
});

const updateDeliveryController = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.updateDelivery(
    idSchema.parse(req.params.id),
    updateDeliveryValidator.parse(req.body), req.user.id
  );

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Delivery updated successfully",
    data: delivery,
  });
});

const updateDeliveryStatusController = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.updateDeliveryStatus(
    idSchema.parse(req.params.id),
    deliveryStatusValidator.parse(req.body.status), req.user.id
  );

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Delivery status updated successfully",
    data: delivery,
  });
});

const deleteDeliveryController = asyncHandler(async (req, res) => {
  const result = await deliveryService.deleteDelivery(idSchema.parse(req.params.id), req.user.id);

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: result.message,
  });
});

export {
  createDeliveryController,
  getDeliveriesController,
  getDeliveryByIdController,
  getDeliveryByShipmentIdController,
  updateDeliveryController,
  updateDeliveryStatusController,
  deleteDeliveryController,
};
