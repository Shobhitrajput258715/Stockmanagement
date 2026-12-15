import {idSchema} from "../validators/logistics.validator.js";
import { createShipmentSchema, updateShipmentSchema } from "../validators/Shipment.validator.js";
import { STATUS_CODE } from "../constants/status.code.js";

import {
    createShipment,
    getAllShipments,
    getShipmentById,
    updateShipment,
    deleteShipment,
} from "../services/Shipment.service.js";


const createShipmentController = async (req, res, next) => {
  try {
    const shipment = await createShipment(createShipmentSchema.parse(req.body), req.user.id);

    return res.status(STATUS_CODE.CREATED).json({
      success: true,
      message: "Shipment created successfully",
      data: shipment,
    });
  } catch (error) {
    next(error);
  }
};


const getAllShipmentsController = async (req, res, next) => {
  try {
    const shipments = await getAllShipments();

    return res.status(STATUS_CODE.SUCCESS).json({
      success: true,
      count: shipments.length,
      data: shipments,
    });
  } catch (error) {
    next(error);
  }
};


const getShipmentByIdController = async (req, res, next) => {
  try {
    const shipment = await getShipmentById(idSchema.parse(req.params.id));

    return res.status(STATUS_CODE.SUCCESS).json({
      success: true,
      data: shipment,
    });
  } catch (error) {
    next(error);
  }
};


const updateShipmentController = async (req, res, next) => {
  try {
    const shipment = await updateShipment(
      idSchema.parse(req.params.id),
      updateShipmentSchema.parse(req.body), req.user.id
    );

    return res.status(STATUS_CODE.SUCCESS).json({
      success: true,
      message: "Shipment updated successfully",
      data: shipment,
    });
  } catch (error) {
    next(error);
  }
};


const deleteShipmentController = async (req, res, next) => {
  try {
    await deleteShipment(idSchema.parse(req.params.id), req.user.id);

    return res.status(STATUS_CODE.SUCCESS).json({
      success: true,
      message: "Shipment deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};


export {
    createShipmentController,
    getAllShipmentsController,
    getShipmentByIdController,
    updateShipmentController,
    deleteShipmentController,
};
