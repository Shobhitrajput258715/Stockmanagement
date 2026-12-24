import { asyncHandler } from "../utils/asyncHandler.js";
import * as service from "../services/stockWorkflow.service.js";
import {
  acceptStockSchema,
  deliveryListSchema,
  idSchema,
  rejectStockSchema,
  stockDeliverySchema,
  stockDeliveryUpdateSchema,
  stockEntrySchema,
  stockEntryUpdateSchema,
  stockListSchema,
  trackingSchema,
  transferSchema,
  stockOutListSchema,
} from "../validators/stockWorkflow.validator.js";

const ok = (res, data, status = 200) =>
  res.status(status).json({ success: true, data });

// export const operationsDashboard = asyncHandler(async (_req, res) =>
  
//   ok(res, await service.operationsDashboard()),
// );
export const operationsDashboard = asyncHandler(async (_req, res) => {
  try {
    const data = await service.operationsDashboard();

    console.log("Operations Dashboard Data:", data);

    return ok(res, data);

  } catch (error) {
    console.error("❌ Operations Dashboard Error:", error);
    console.error("Error Message:", error.message);
    console.error("Error Stack:", error.stack);

    throw error;
  }
});
export const logisticsDashboard = asyncHandler(async (_req, res) =>
  ok(res, await service.logisticsDashboard()),
);
export const reports = asyncHandler(async (_req, res) =>
  ok(res, await service.stockReports()),
);
export const listEntries = asyncHandler(async (req, res) =>
  res.json({
    success: true,
    ...(await service.listEntries(stockListSchema.parse(req.query))),
  }),
);
export const getEntry = asyncHandler(async (req, res) =>
  ok(res, await service.getEntry(idSchema.parse(req.params.id))),
);
export const createEntry = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.createEntry(
      stockEntrySchema.parse(req.body),
      req.file,
      req.user.id,
    ),
    201,
  ),
);
export const updateEntry = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.updateEntry(
      idSchema.parse(req.params.id),
      stockEntryUpdateSchema.parse(req.body),
      req.user.id,
    ),
  ),
);
export const deleteEntry = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.deleteEntry(idSchema.parse(req.params.id), req.user.id),
  ),
);
export const attachInvoice = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.attachInvoice(
      idSchema.parse(req.params.id),
      req.file,
      req.user.id,
    ),
  ),
);

export const invoice = asyncHandler(async (req, res) => {
  const file = await service.invoiceFile(idSchema.parse(req.params.id));
  const name = file.fileName.replace(/["\\\r\n]/g, "_");
  res
    .set({
      "Content-Type": file.mimeType,
      "Content-Length": String(file.size),
      "Content-Disposition": `inline; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    })
    .send(Buffer.from(file.content));
});

export const sendToLogistics = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.sendToLogistics(
      idSchema.parse(req.params.id),
      transferSchema.parse(req.body ?? {}).remarks,
      req.user.id,
    ),
  ),
);
export const acceptStock = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.receiveStock(
      idSchema.parse(req.params.id),
      "ACCEPTED",
      acceptStockSchema.parse(req.body ?? {}).remarks,
      req.user.id,
    ),
  ),
);
export const rejectStock = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.receiveStock(
      idSchema.parse(req.params.id),
      "REJECTED",
      rejectStockSchema.parse(req.body ?? {}).reason,
      req.user.id,
    ),
  ),
);
export const addTracking = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.addTracking(
      idSchema.parse(req.params.id),
      trackingSchema.parse(req.body),
      req.user.id,
    ),
    201,
  ),
);
export const listDeliveries = asyncHandler(async (req, res) =>
  res.json({
    success: true,
    ...(await service.listDeliveries(deliveryListSchema.parse(req.query))),
  }),
);
export const getDelivery = asyncHandler(async (req, res) =>
  ok(res, await service.getDelivery(idSchema.parse(req.params.id))),
);
export const createDelivery = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.createDelivery(
      stockDeliverySchema.parse(req.body),
      req.user.id,
    ),
    201,
  ),
);
export const updateDelivery = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.updateDelivery(
      idSchema.parse(req.params.id),
      stockDeliveryUpdateSchema.parse(req.body),
      req.user.id,
    ),
  ),
);

export const listStockOuts = asyncHandler(async (req, res) =>
  res.json({
    success: true,
    ...await service.listStockOuts(stockOutListSchema.parse(req.query)),
  }),
);