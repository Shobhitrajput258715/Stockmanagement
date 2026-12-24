import { z } from 'zod';

const emptyToUndefined = value =>
  value === '' || value === null ? undefined : value;

const optionalDate = z.preprocess(
  emptyToUndefined,
  z.coerce.date().optional(),
);

const optionalMoney = z.preprocess(
  emptyToUndefined,
  z.coerce.number().finite().min(0).max(9999999999.99).optional(),
);

const text = (max, min = 0) =>
  z.string().trim().min(min).max(max);

export const idSchema =
  z.coerce.number().int().positive().max(2147483647);

export const stockEntrySchema = z.object({
  invoiceNumber: text(80, 1),
  invoiceDate: optionalDate,
  supplierName: text(160, 1),
  supplierContact: z.preprocess(
    emptyToUndefined,
    text(80).optional(),
  ),
  itemName: text(180, 1),
  itemDescription: z.preprocess(
    emptyToUndefined,
    text(3000).optional(),
  ),
  category: z.preprocess(
    emptyToUndefined,
    text(100).optional(),
  ),
  quantity: z.coerce.number().int().positive().max(2147483647),
  unit: text(40, 1),
  unitPrice: optionalMoney,
  totalAmount: optionalMoney,
  warehouse: text(180, 1),
  receivedDate: optionalDate,
  remarks: z.preprocess(
    emptyToUndefined,
    text(3000).optional(),
  ),
});

export const stockEntryUpdateSchema =
  stockEntrySchema.partial().refine(
    value => Object.keys(value).length > 0,
    'Provide at least one field to update',
  );

const workflowStatuses = [
  'PENDING',
  'SENT_TO_LOGISTICS',
  'RECEIVED',
  'REJECTED',
  'PROCESSING',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED',
];

export const stockListSchema = z.object({
  search: z.string().trim().max(160).default(''),
  status: z.string().trim().max(200).optional(),
  transferred: z.enum(['true', 'false']).optional(),
  from: optionalDate,
  to: optionalDate,
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum([
    'entryNumber',
    'invoiceNumber',
    'supplierName',
    'itemName',
    'quantity',
    'status',
    'createdAt',
    'receivedDate',
  ]).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})
  .refine(
    value => !value.from || !value.to || value.from <= value.to,
    'Start date must not follow end date',
  )
  .refine(
    value =>
      !value.status ||
      value.status
        .split(',')
        .every(status => workflowStatuses.includes(status)),
    'Invalid stock status',
  );

export const deliveryListSchema = z.object({
  search: z.string().trim().max(160).default(''),
  status: z.string().trim().max(120).optional(),
  stockOut: z.enum(['true', 'false']).optional(),
  from: optionalDate,
  to: optionalDate,
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
  .refine(
    value => !value.from || !value.to || value.from <= value.to,
    'Start date must not follow end date',
  )
  .refine(
    value =>
      !value.status ||
      value.status
        .split(',')
        .every(status =>
          [
            'PENDING',
            'ASSIGNED',
            'IN_TRANSIT',
            'DELIVERED',
            'COMPLETED',
            'FAILED',
          ].includes(status),
        ),
    'Invalid delivery status',
  );

export const stockOutListSchema = z.object({
  search: z.string().trim().max(160).default(''),
  from: optionalDate,
  to: optionalDate,
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  stockOut: z.enum(['true', 'false']).optional(),
}).refine(
  value => !value.from || !value.to || value.from <= value.to,
  'Start date must not follow end date',
);

const shortRemarks = z.preprocess(
  emptyToUndefined,
  text(2000).optional(),
);

export const transferSchema = z.object({
  remarks: shortRemarks,
});

export const acceptStockSchema = z.object({
  remarks: shortRemarks,
});

export const rejectStockSchema = z.object({
  reason: text(2000, 3),
});

export const trackingSchema = z.object({
  status: z.enum(['PROCESSING']),
  location: text(180, 1),
  remarks: shortRemarks,
});

export const stockDeliverySchema = z.object({
  stockEntryId: idSchema,
  quantity: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().max(2147483647).optional(),
  ),
  deliveryDate: z.coerce.date(),
  destination: text(240, 1),
  receiverName: text(160, 1),
  receiverContact: z.preprocess(
    emptyToUndefined,
    text(80).optional(),
  ),
  transportDetails: z.preprocess(
    emptyToUndefined,
    text(300).optional(),
  ),
  trackingNumber: z.preprocess(
    emptyToUndefined,
    text(120).optional(),
  ),
  remarks: shortRemarks,
});

export const stockDeliveryUpdateSchema = z.object({
  quantity: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().max(2147483647).optional(),
  ),
  deliveryDate: z.coerce.date().optional(),
  destination: text(240, 1).optional(),
  receiverName: text(160, 1).optional(),
  receiverContact: z.preprocess(
    emptyToUndefined,
    text(80).optional(),
  ),
  transportDetails: z.preprocess(
    emptyToUndefined,
    text(300).optional(),
  ),
  trackingNumber: z.preprocess(
    emptyToUndefined,
    text(120).optional(),
  ),
  remarks: shortRemarks,
  status: z.enum([
    'PENDING',
    'ASSIGNED',
    'IN_TRANSIT',
    'DELIVERED',
    'COMPLETED',
    'FAILED',
  ]).optional(),
}).refine(
  value => Object.values(value).some(item => item !== undefined),
  'Provide at least one field to update',
);