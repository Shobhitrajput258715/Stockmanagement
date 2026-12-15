import {idSchema} from "../validators/logistics.validator.js";
import auditLog from "../utils/AuditLog.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { STATUS_CODE } from "../constants/status.code.js";
import { serializeBigInt } from "../utils/bigIntSerializer.js";

import {
  createOrderTracking,
  getOrderTrackings,
  getOrderTrackingById,
  updateOrderTracking,
  deleteOrderTracking,
} from "../services/OrderTracking.service.js";

import {
  createOrderTrackingValidator,
  updateOrderTrackingValidator,
} from "../validators/OrderTracking.validator.js";

const createOrderTrackingController = asyncHandler(async (req, res) => {
  const validatedData = createOrderTrackingValidator.parse(req.body);

  const result = await createOrderTracking(validatedData);
  await auditLog({userId:req.user.id,action:"CREATE",module:"ORDERTRACKING",activity:"OrderTracking create"});

  return res.status(STATUS_CODE.CREATED).json({
    success: true,
    message: "Order Tracking created successfully",
    data: serializeBigInt(result),
  });
});

const getOrderTrackingsController = asyncHandler(async (req, res) => {
  const result = await getOrderTrackings();

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    count: result.length,
    data: serializeBigInt(result),
  });
});

const getOrderTrackingByIdController = asyncHandler(async (req, res) => {
  const id = idSchema.parse(req.params.id);

  const result = await getOrderTrackingById(id);

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    data: serializeBigInt(result),
  });
});

const updateOrderTrackingController = asyncHandler(async (req, res) => {
  const id = idSchema.parse(req.params.id);

  const validatedData = updateOrderTrackingValidator.parse(req.body);

  const result = await updateOrderTracking(id, validatedData);
  await auditLog({userId:req.user.id,action:"UPDATE",module:"ORDERTRACKING",activity:"OrderTracking update"});

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Order Tracking updated successfully",
    data: serializeBigInt(result),
  });
});

const deleteOrderTrackingController = asyncHandler(async (req, res) => {
  const id = idSchema.parse(req.params.id);

  const result = await deleteOrderTracking(id);
  await auditLog({userId:req.user.id,action:"DELETE",module:"ORDERTRACKING",activity:"OrderTracking delete"});

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: result.message,
  });
});

export {
  createOrderTrackingController,
  getOrderTrackingsController,
  getOrderTrackingByIdController,
  updateOrderTrackingController,
  deleteOrderTrackingController,
};