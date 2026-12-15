import {idSchema} from "../validators/logistics.validator.js";
import { createOrderValidator } from "../validators/order.validator.js";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { STATUS_CODE } from "../constants/status.code.js";

import {
  createOrder,
  getOrders,
  updateOrder,
  searchOrders,
  deleteOrder,
} from "../services/order.service.js";
import { createAuditLog } from "../services/AuditLog.service.js";

const createOrderController = asyncHandler(async (req, res) => {
  
  const order = await createOrder(createOrderValidator.parse(req.body),req.user.id);

  await createAuditLog({userId:req.user.id,action:"CREATE",module:"ORDER",activity:`Order ${order.id} created`});

  return res.status(STATUS_CODE.CREATED).json({
    success: true,
    message: "Order created successfully",
    data: order,
  });
});

const getOrdersController = asyncHandler(async (req, res) => {
  const orders = await getOrders();

  await createAuditLog({
      userId: req.user.id,
      action: "GET",
      module: "ORDER",
      activity: "Order fetched successfully",
  });

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Orders fetched successfully",
    data: orders,
  });
});

const updateOrderController = asyncHandler(async (req, res) => {
  const order = await updateOrder(
    idSchema.parse(req.params.id),
    createOrderValidator.partial().extend({status: z.enum(["PENDING", "CONFIRMED", "CANCELLED"]).optional()}).parse(req.body)
  );

  await createAuditLog({
      userId: req.user.id,
      action: "PATCH",
      module: "ORDER",
      activity: "Order updated successfully",
  });

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Order updated successfully",
    data: order,
  });
});

const searchOrdersController = asyncHandler(async (req, res) => {
  const {
    search = "",
    page = 1,
    limit = 10,
  } = req.query;

  const result = await searchOrders(
    z.string().max(200).parse(search),
    z.coerce.number().int().positive().parse(page),
    z.coerce.number().int().min(1).max(100).parse(limit)
  );

  await createAuditLog({
      userId: req.user.id,
      action: "GET",
      module: "ORDER",
      activity: "Orders fetched successfully",
  });

  return res.status(200).json({
    success: true,
    message: "Orders fetched successfully",
    data: result.orders,
    pagination: result.pagination,
  });
});

const deleteOrderController = asyncHandler(async (req, res) => {
  await deleteOrder(idSchema.parse(req.params.id));

  await createAuditLog({
      userId: req.user.id,
      action: "DELETE",
      module: "ORDER",
      activity: "Order deleted successfully",
  });

  return res.status(STATUS_CODE.SUCCESS).json({
    success: true,
    message: "Order deleted successfully",
  });
});


export {
  createOrderController,
  getOrdersController,
  updateOrderController,
  searchOrdersController,
  deleteOrderController,
};
