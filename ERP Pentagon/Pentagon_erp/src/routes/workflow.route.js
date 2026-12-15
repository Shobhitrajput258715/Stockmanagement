import express from "express";
import { z } from "zod";
import auth from "../middleware/auth.middleware.js";
import {
  requireRoles,
  sharedOrderRoles,
} from "../middleware/logistics.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { idSchema } from "../validators/logistics.validator.js";
import { issue } from "../services/customerTracking.service.js";
import { receiveReturn, recordRefund } from "../services/logistics.service.js";
import * as w from "../services/workflow.service.js";
const router = express.Router();
router.use(auth, requireRoles(sharedOrderRoles));
const note = z.object({ note: z.string().trim().max(2000).optional() });
const reason = z.object({ note: z.string().trim().min(3).max(2000) });
const ok = (res, data, status = 200) =>
  res.status(status).json({ success: true, data });
const orderId = (req) => idSchema.parse(req.params.id);
const queues = [
  ["sales", w.salesRoles, ["DRAFT"]],
  ["management", w.managementRoles, ["MANAGEMENT_REVIEW"]],
  [
    "operations",
    w.operationsRoles,
    ["OPERATIONS_PENDING", "PREPARING", "QUALITY_CHECKED", "PACKED"],
  ],
  [
    "logistics",
    w.dispatchRoles,
    ["LOGISTICS_READY", "SHIPMENT_READY", "IN_DELIVERY"],
  ],
];
for (const [name, roles, stages] of queues)
  router.get(
    `/queues/${name}`,
    requireRoles(roles),
    asyncHandler(async (req, res) => {
      const q = z
        .object({
          page: z.coerce.number().int().min(1).max(100000).default(1),
          limit: z.coerce.number().int().min(1).max(100).default(20),
        })
        .parse(req.query);
      res.json({ success: true, ...(await w.queue(stages, q.page, q.limit)) });
    }),
  );
router.get(
  "/orders/:id",
  asyncHandler(async (req, res) => ok(res, await w.detail(orderId(req)))),
);
function action(path, roles, from, to, status, required = false) {
  router.post(
    `/orders/:id/${path}`,
    requireRoles(roles),
    asyncHandler(async (req, res) =>
      ok(
        res,
        await w.transition(
          orderId(req),
          from,
          to,
          req.user.id,
          path.toUpperCase(),
          (required ? reason : note).parse(req.body ?? {}).note,
          status,
        ),
      ),
    ),
  );
}
action("submit", w.salesRoles, ["DRAFT"], "MANAGEMENT_REVIEW");
router.post(
  "/orders/:id/approve",
  requireRoles(w.managementRoles),
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        commercialVerified: z.literal(true),
        paymentTermsVerified: z.literal(true),
        note: z.string().trim().max(1800).optional(),
      })
      .parse(req.body);
    ok(
      res,
      await w.transition(
        orderId(req),
        ["MANAGEMENT_REVIEW"],
        "OPERATIONS_PENDING",
        req.user.id,
        "APPROVE",
        `Commercial and payment terms verified. ${data.note || ""}`,
        "CONFIRMED",
      ),
    );
  }),
);
action(
  "return-to-sales",
  w.managementRoles,
  ["MANAGEMENT_REVIEW"],
  "DRAFT",
  undefined,
  true,
);
router.post(
  "/orders/:id/cancel",
  requireRoles(w.managementRoles),
  asyncHandler(async (req, res) =>
    ok(
      res,
      await w.cancel(orderId(req), req.user.id, reason.parse(req.body).note),
    ),
  ),
);
router.post(
  "/orders/:id/reserve-stock",
  requireRoles(w.operationsRoles),
  asyncHandler(async (req, res) =>
    ok(
      res,
      await w.reserve(
        orderId(req),
        z
          .object({
            items: z
              .array(z.object({ orderItemId: idSchema, productId: idSchema }))
              .min(1)
              .max(500),
          })
          .parse(req.body).items,
        req.user.id,
      ),
    ),
  ),
);
action("quality-check", w.operationsRoles, ["PREPARING"], "QUALITY_CHECKED");
action("pack", w.operationsRoles, ["QUALITY_CHECKED"], "PACKED");
action("handover", w.operationsRoles, ["PACKED"], "LOGISTICS_READY");
router.post(
  "/orders/:id/procurement",
  requireRoles(w.operationsRoles),
  asyncHandler(async (req, res) =>
    ok(
      res,
      await w.requestProcurement(
        orderId(req),
        z
          .object({
            productId: idSchema,
            quantity: idSchema,
            note: z.string().max(2000).optional(),
          })
          .parse(req.body),
        req.user.id,
      ),
      201,
    ),
  ),
);
router.post(
  "/orders/:id/procurement/:requestId/review",
  requireRoles(w.managementRoles),
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        status: z.enum(["APPROVED", "REJECTED"]),
        note: z.string().max(2000).optional(),
      })
      .parse(req.body);
    ok(
      res,
      await w.procurementAction(
        orderId(req),
        idSchema.parse(req.params.requestId),
        data.status,
        req.user.id,
        data.note,
      ),
    );
  }),
);
router.post(
  "/orders/:id/procurement/:requestId/receive",
  requireRoles(w.operationsRoles),
  asyncHandler(async (req, res) =>
    ok(
      res,
      await w.procurementAction(
        orderId(req),
        idSchema.parse(req.params.requestId),
        "RECEIVED",
        req.user.id,
        note.parse(req.body ?? {}).note,
      ),
    ),
  ),
);
router.get(
  "/procurement/pending",
  requireRoles(w.managementRoles),
  asyncHandler(async (req, res) => {
    const { default: db } = await import("../config/db.js");
    const q = z
      .object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
      })
      .parse(req.query);
    ok(
      res,
      await db.workflowProcurement.findMany({
        where: { status: "PENDING" },
        orderBy: { id: "asc" },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
    );
  }),
);
router.get(
  "/inventory",
  requireRoles(w.operationsRoles),
  asyncHandler(async (req, res) => {
    const { default: db } = await import("../config/db.js");
    const q = z
      .object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(50),
      })
      .parse(req.query);
    ok(
      res,
      await db.inventory.findMany({
        include: { product: true },
        orderBy: { id: "asc" },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
    );
  }),
);
router.post(
  "/inventory/:productId/adjust",
  requireRoles(["SUPER_ADMIN", "OPERATIONS_MANAGER"]),
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        delta: z
          .number()
          .int()
          .min(-1000000)
          .max(1000000)
          .refine((x) => x !== 0),
        note: z.string().trim().min(3).max(2000),
      })
      .parse(req.body);
    ok(
      res,
      await w.adjustStock(
        idSchema.parse(req.params.productId),
        data,
        req.user.id,
      ),
    );
  }),
);
router.post(
  "/orders/:id/customer-access",
  requireRoles(w.dispatchRoles),
  asyncHandler(async (req, res) => {
    res.set("Cache-Control", "no-store");
    ok(res, await issue(orderId(req), req.user.id), 201);
  }),
);
router.post(
  "/returns/:id/receive",
  requireRoles(w.operationsRoles),
  asyncHandler(async (req, res) =>
    ok(
      res,
      await receiveReturn(
        orderId(req),
        z
          .object({
            restockedQuantity: z.number().int().min(0).max(2147483647),
            note: z.string().trim().max(2000).optional(),
          })
          .parse(req.body),
        req.user.id,
      ),
    ),
  ),
);
router.post(
  "/returns/:id/record-refund",
  requireRoles([
    "SUPER_ADMIN",
    "FINANCE_MANAGER",
    "FINANCE_DIRECTOR",
    "ACCOUNTANT",
  ]),
  asyncHandler(async (req, res) =>
    ok(
      res,
      await recordRefund(
        orderId(req),
        z
          .object({
            amount: z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/),
            reference: z.string().trim().min(1).max(200),
          })
          .parse(req.body),
        req.user.id,
      ),
    ),
  ),
);
export default router;
