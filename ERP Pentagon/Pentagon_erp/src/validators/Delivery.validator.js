import { z } from "zod";

const createDeliveryValidator = z.object({
  shipmentId: z.coerce.number().int().positive(),

  deliveryPerson: z.string().min(2).max(100),

  deliveryPhone: z.string().min(10).max(15),

  status: z.enum([
    "PENDING",
    "ASSIGNED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "FAILED",
  ]).optional(),

  expectedDate: z.coerce.date().optional(),

  deliveredDate: z.coerce.date().optional(),

  deliveryAddress: z.string().optional(),

  remarks: z.string().optional(),
});

const updateDeliveryValidator = createDeliveryValidator.partial();

export {
  createDeliveryValidator,
  updateDeliveryValidator,
};
export const deliveryStatusValidator = z.enum(["PENDING", "ASSIGNED", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED"]);
