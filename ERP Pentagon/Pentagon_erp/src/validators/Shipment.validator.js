import { z } from "zod";

const shipmentStatus = z.enum([
  "READY",
  "DISPATCHED",
  "IN_TRANSIT",
  "CANCELLED",
  "DELIVERED",
  "DELAYED",
]);

export const createShipmentSchema = z.object({
  orderId: z.coerce.number().int().positive(),

  status: shipmentStatus.optional(),

  trackingNumber: z.string().trim().nullable().optional(),

  carrier: z.string().trim().nullable().optional(),

  expectedDate: z.coerce.date().nullable().optional(),

  shippedDate: z.coerce.date().nullable().optional(),

  deliveredDate: z.coerce.date().nullable().optional(),
});

export const updateShipmentSchema = createShipmentSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required to update",
    }
  );
