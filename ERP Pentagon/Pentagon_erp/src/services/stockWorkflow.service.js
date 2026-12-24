import { randomBytes } from 'node:crypto';
import prisma from '../config/db.js';
import { createAuditLog } from './AuditLog.service.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/error.js';

const serializable = {
  isolationLevel: 'Serializable',
  maxWait: 10000,
  timeout: 20000,
};
const invoiceMetadata = {
  select: { id: true, fileName: true, mimeType: true, size: true, createdAt: true },
};
const person = { select: { id: true, name: true, empcode: true } };

const entryListInclude = {
  invoiceDocument: invoiceMetadata,
  stockOuts: {
    include: {
      createdBy: person,
      delivery: {
        select: { id: true, deliveryNumber: true, status: true },
      },
    },
    orderBy: { stockOutAt: 'desc' },
  },
  transfers: {
    include: { sentBy: person },
    orderBy: { transferAt: 'desc' },
    take: 1,
  },
  receipts: {
    include: { receivedBy: person },
    orderBy: { receivedAt: 'desc' },
    take: 1,
  },
  trackingEvents: { orderBy: { createdAt: 'desc' }, take: 1 },
};

const entryDetailInclude = {
  ...entryListInclude,
  createdBy: person,
  transfers: {
    include: { sentBy: person },
    orderBy: { transferAt: 'desc' },
  },
  receipts: {
    include: { receivedBy: person },
    orderBy: { receivedAt: 'desc' },
  },
  trackingEvents: {
    include: { createdBy: person },
    orderBy: { createdAt: 'desc' },
  },
  deliveries: {
    include: { createdBy: person },
    orderBy: { createdAt: 'desc' },
  },
  activities: {
    include: { performedBy: person },
    orderBy: { createdAt: 'desc' },
  },
};

const acceptedStatuses = [
  'RECEIVED',
  'PROCESSING',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED',
];
const receivedStatuses = ['RECEIVED', 'PROCESSING'];

function generatedNumber(prefix) {
  const day = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  return `${prefix}-${day}-${randomBytes(4).toString('hex').toUpperCase()}`;
}

function invoiceKey(number) {
  return number.normalize('NFKC').trim().toLocaleUpperCase('en-US');
}

function normalizeFile(file) {
  if (!file) return null;

  const bytes = file.buffer;
  const isPdf =
    bytes.length >= 5 &&
    bytes.subarray(0, 5).toString('ascii') === '%PDF-';
  const isPng =
    bytes.length >= 8 &&
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg =
    bytes.length >= 3 &&
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255;

  const mimeType = isPdf
    ? 'application/pdf'
    : isPng
      ? 'image/png'
      : isJpeg
        ? 'image/jpeg'
        : null;

  if (!mimeType || file.mimetype !== mimeType) {
    throw new BadRequestError(
      'Invoice must be a valid PDF, JPG, JPEG or PNG file',
    );
  }
  if (bytes.length === 0 || bytes.length > 10 * 1024 * 1024) {
    throw new BadRequestError('Invoice must be smaller than 10 MB');
  }

  const fileName =
    String(file.originalname || 'invoice')
      .split(/[\\/]/)
      .pop()
      .replace(/[\r\n\0]/g, '')
      .slice(0, 240) || 'invoice';

  return { fileName, mimeType, size: bytes.length, content: bytes };
}

async function recordActivity(
  tx,
  entry,
  userId,
  action,
  module,
  previousStatus,
  newStatus,
  remarks,
) {
  await tx.stockActivity.create({
    data: {
      stockEntryId: entry.id,
      invoiceNumber: entry.invoiceNumber,
      action,
      module,
      previousStatus: previousStatus ?? null,
      newStatus: newStatus ?? null,
      performedById: Number(userId),
      remarks: remarks || null,
    },
  });

  await createAuditLog(
    {
      userId,
      action,
      module: `STOCK_${module}`,
      activity:
        `${entry.entryNumber} / invoice ${entry.invoiceNumber}: ${action}` +
        (remarks ? ` — ${remarks}` : ''),
    },
    tx,
  );
}

async function loadEntry(tx, id, include = entryDetailInclude) {
  const entry = await tx.stockEntry.findUnique({
    where: { id },
    include,
  });
  if (!entry) throw new NotFoundError('Stock entry not found');
  return entry;
}

function entryData(data) {
  return {
    ...data,
    ...(data.invoiceNumber !== undefined
      ? { invoiceKey: invoiceKey(data.invoiceNumber) }
      : {}),
  };
}

function paginationResult(data, total, q) {
  return {
    data,
    pagination: {
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.ceil(total / q.limit),
    },
  };
}

export async function 
createEntry(data, file, userId) {
  const document = normalizeFile(file);
  const entryFields = entryData(data);

  if (
    entryFields.unitPrice !== undefined &&
    entryFields.totalAmount === undefined
  ) {
    entryFields.totalAmount = Number(
      (entryFields.unitPrice * entryFields.quantity).toFixed(2),
    );
  }

  return prisma.$transaction(async tx => {
    const entry = await tx.stockEntry.create({
      data: {
        ...entryFields,
        availableQuantity: entryFields.quantity,
        entryNumber: generatedNumber('STK'),
        createdById: Number(userId),
        ...(document
          ? { invoiceDocument: { create: document } }
          : {}),
      },
    });

    await recordActivity(
      tx,
      entry,
      userId,
      'STOCK_ENTRY_CREATED',
      'OPERATIONS',
      null,
      'PENDING',
      data.remarks,
    );

    return loadEntry(tx, entry.id);
  }, serializable);
}

export async function listEntries(q) {
  const where = {};

  if (q.status) where.status = { in: q.status.split(',') };
  if (q.transferred === 'true') where.transfers = { some: {} };
  if (q.transferred === 'false') where.transfers = { none: {} };

  if (q.from || q.to) {
    where.createdAt = {
      ...(q.from ? { gte: q.from } : {}),
      ...(q.to
        ? { lt: new Date(q.to.getTime() + 86400000) }
        : {}),
    };
  }

  if (q.search) {
    where.OR = [
      { invoiceNumber: { contains: q.search, mode: 'insensitive' } },
      { entryNumber: { contains: q.search, mode: 'insensitive' } },
      { supplierName: { contains: q.search, mode: 'insensitive' } },
      { itemName: { contains: q.search, mode: 'insensitive' } },
      { itemDescription: { contains: q.search, mode: 'insensitive' } },
      ...(/^\d+$/.test(q.search) && Number(q.search) <= 2147483647
        ? [{ id: Number(q.search) }]
        : []),
    ];
  }

  const [data, total] = await prisma.$transaction([
    prisma.stockEntry.findMany({
      where,
      orderBy: { [q.sortBy]: q.sortOrder },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: entryListInclude,
    }),
    prisma.stockEntry.count({ where }),
  ]);

  return paginationResult(data, total, q);
}

export async function getEntry(id) {
  return loadEntry(prisma, id);
}

export async function updateEntry(id, data, userId) {
  return prisma.$transaction(async tx => {
    const old = await loadEntry(tx, id, entryListInclude);

    if (!['PENDING', 'REJECTED'].includes(old.status)) {
      throw new ConflictError(
        'Stock information can only be edited before Logistics accepts it',
      );
    }

    const update = entryData(data);
    if (data.quantity !== undefined) {
      update.availableQuantity = data.quantity;
    }

    if (
      data.totalAmount === undefined &&
      (data.quantity !== undefined || data.unitPrice !== undefined)
    ) {
      const quantity = data.quantity ?? old.quantity;
      const unitPrice =
        data.unitPrice ??
        (old.unitPrice === null ? undefined : Number(old.unitPrice));

      if (unitPrice !== undefined) {
        update.totalAmount = Number(
          (unitPrice * quantity).toFixed(2),
        );
      }
    }

    const status = old.status === 'REJECTED' ? 'PENDING' : old.status;
    const entry = await tx.stockEntry.update({
      where: { id },
      data: { ...update, status },
    });

    await recordActivity(
      tx,
      entry,
      userId,
      'STOCK_ENTRY_UPDATED',
      'OPERATIONS',
      old.status,
      status,
      data.remarks,
    );

    return loadEntry(tx, entry.id);
  }, serializable);
}

export async function deleteEntry(id, userId) {
  return prisma.$transaction(async tx => {
    const entry = await loadEntry(tx, id, entryListInclude);
    if (entry.status !== 'PENDING') {
      throw new ConflictError('Only pending stock entries can be deleted');
    }

    const [transfers, receipts, tracking, deliveries] =
      await Promise.all([
        tx.stockTransfer.count({ where: { stockEntryId: id } }),
        tx.stockReceipt.count({ where: { stockEntryId: id } }),
        tx.stockTrackingEvent.count({ where: { stockEntryId: id } }),
        tx.stockDelivery.count({ where: { stockEntryId: id } }),
      ]);

    if (transfers || receipts || tracking || deliveries) {
      throw new ConflictError(
        'Stock with handover or Logistics history cannot be deleted',
      );
    }

    await tx.stockActivity.deleteMany({
      where: { stockEntryId: id },
    });

    await createAuditLog(
      {
        userId,
        action: 'STOCK_ENTRY_DELETED',
        module: 'OPERATIONS',
        activity:
          `${entry.entryNumber} / invoice ${entry.invoiceNumber}: ` +
          'pending stock entry deleted',
      },
      tx,
    );

    await tx.stockEntry.delete({ where: { id } });
    return { id, entryNumber: entry.entryNumber };
  }, serializable);
}

export async function attachInvoice(id, file, userId) {
  const document = normalizeFile(file);
  if (!document) {
    throw new BadRequestError('Choose an invoice file to upload');
  }

  return prisma.$transaction(async tx => {
    const entry = await loadEntry(tx, id, entryListInclude);

    if (!['PENDING', 'REJECTED'].includes(entry.status)) {
      throw new ConflictError(
        'Invoice documents can only be changed before Logistics accepts the stock',
      );
    }

    await tx.stockInvoiceDocument.upsert({
      where: { stockEntryId: id },
      create: { stockEntryId: id, ...document },
      update: document,
    });

    await recordActivity(
      tx,
      entry,
      userId,
      'INVOICE_UPLOADED',
      'OPERATIONS',
      entry.status,
      entry.status,
      document.fileName,
    );

    return loadEntry(tx, id);
  }, serializable);
}

export async function invoiceFile(id) {
  const file = await prisma.stockInvoiceDocument.findUnique({
    where: { stockEntryId: id },
    select: {
      fileName: true,
      mimeType: true,
      size: true,
      content: true,
    },
  });

  if (!file) {
    throw new NotFoundError('Invoice document not found');
  }
  return file;
}

export async function sendToLogistics(id, remarks, userId) {
  return prisma.$transaction(async tx => {
    const old = await loadEntry(tx, id, entryListInclude);

    if (old.status !== 'PENDING') {
      throw new ConflictError(
        'Only pending stock can be sent to Logistics',
      );
    }

    const entry = await tx.stockEntry.update({
      where: { id },
      data: { status: 'SENT_TO_LOGISTICS' },
    });

    await tx.stockTransfer.create({
      data: {
        stockEntryId: id,
        sentById: Number(userId),
        remarks: remarks || null,
      },
    });

    await tx.stockTrackingEvent.create({
      data: {
        stockEntryId: id,
        status: 'SENT_TO_LOGISTICS',
        location: entry.warehouse,
        remarks: remarks || 'Stock handed over to Logistics',
        createdById: Number(userId),
      },
    });

    await recordActivity(
      tx,
      entry,
      userId,
      'STOCK_SENT_TO_LOGISTICS',
      'OPERATIONS',
      old.status,
      entry.status,
      remarks,
    );

    return loadEntry(tx, id);
  }, serializable);
}

export async function receiveStock(id, decision, remarks, userId) {
  return prisma.$transaction(async tx => {
    const old = await loadEntry(tx, id, entryListInclude);

    if (old.status !== 'SENT_TO_LOGISTICS') {
      throw new ConflictError(
        'Only stock sent by Operations can be accepted or rejected',
      );
    }

    const status =
      decision === 'ACCEPTED' ? 'RECEIVED' : 'REJECTED';

    const entry = await tx.stockEntry.update({
      where: { id },
      data: {
        status,
        ...(decision === 'ACCEPTED'
          ? { currentLocation: old.warehouse }
          : {}),
      },
    });

    await tx.stockReceipt.create({
      data: {
        stockEntryId: id,
        receivedById: Number(userId),
        status: decision,
        remarks,
      },
    });

    await tx.stockTrackingEvent.create({
      data: {
        stockEntryId: id,
        status,
        location: entry.currentLocation || entry.warehouse,
        remarks,
        createdById: Number(userId),
      },
    });

    await recordActivity(
      tx,
      entry,
      userId,
      decision === 'ACCEPTED' ? 'STOCK_ACCEPTED' : 'STOCK_REJECTED',
      'LOGISTICS',
      old.status,
      status,
      remarks,
    );

    return loadEntry(tx, id);
  }, serializable);
}

export async function addTracking(id, data, userId) {
  return prisma.$transaction(async tx => {
    const old = await loadEntry(tx, id, entryListInclude);
    const allowed = ['RECEIVED', 'PROCESSING'];

    if (!allowed.includes(old.status)) {
      throw new ConflictError(
        `Cannot change stock from ${old.status} to ${data.status}`,
      );
    }

    if (data.status !== 'PROCESSING') {
      throw new ConflictError(
        'Use Delivery Management to dispatch and stock out',
      );
    }

    const entry = await tx.stockEntry.update({
      where: { id },
      data: {
        status: data.status,
        currentLocation: data.location,
      },
    });

    await tx.stockTrackingEvent.create({
      data: {
        stockEntryId: id,
        status: data.status,
        location: data.location,
        remarks: data.remarks,
        createdById: Number(userId),
      },
    });

    await recordActivity(
      tx,
      entry,
      userId,
      'STOCK_TRACKING_UPDATED',
      'LOGISTICS',
      old.status,
      entry.status,
      data.remarks || data.location,
    );

    return loadEntry(tx, id);
  }, serializable);
}

export async function createDelivery(data, userId) {
  return prisma.$transaction(async tx => {
    const entry = await loadEntry(
      tx,
      data.stockEntryId,
      entryListInclude,
    );

    if (!acceptedStatuses.includes(entry.status)) {
      throw new ConflictError(
        'Delivery can be created only for stock accepted by Logistics',
      );
    }

    const quantity = data.quantity ?? entry.availableQuantity;
   
    if (quantity < 1 || quantity > entry.availableQuantity) {
      throw new ConflictError(
        'Delivery quantity exceeds available stock',
      );
    }
 let remainingQuantity=quantity-data.DeliveryQuantity
    const active = await tx.stockDelivery.count({
      where: {
        stockEntryId: entry.id,
        status: { notIn: ['COMPLETED', 'FAILED'] },
      },
    });

    if (active) {
      throw new ConflictError(
        'This stock entry already has an active delivery',
      );
    }

    const delivery = await tx.stockDelivery.create({
      data: {
        ...data,
        quantity,
        deliveryNumber: generatedNumber('DLV'),
        createdById: Number(userId),
      },
    });

    await recordActivity(
      tx,
      entry,
      userId,
      'DELIVERY_CREATED',
      'LOGISTICS',
      entry.status,
      entry.status,
      `${delivery.deliveryNumber}: ${quantity} ${entry.unit} to ${data.destination}`,
    );

    return tx.stockDelivery.findUnique({
      where: { id: delivery.id },
      include: {
        stockEntry: { include: entryListInclude },
      },
    });
  }, serializable);
}

const deliveryTransitions = {
  PENDING: ['ASSIGNED'],
  ASSIGNED: ['IN_TRANSIT', 'FAILED'],
  IN_TRANSIT: ['DELIVERED', 'FAILED'],
  FAILED: ['ASSIGNED'],
  DELIVERED: ['COMPLETED'],
  COMPLETED: [],
};

const deliveryStockStatus = {
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  COMPLETED: 'COMPLETED',
};

export async function updateDelivery(id, data, userId) {
  return prisma.$transaction(async tx => {
    const old = await tx.stockDelivery.findUnique({
      where: { id },
      include: { stockEntry: true },
    });
    if (!old) throw new NotFoundError('Delivery not found');

    const previousDeliveryStatus = old.status;

    if (
      data.status &&
      data.status !== previousDeliveryStatus &&
      !deliveryTransitions[previousDeliveryStatus].includes(data.status)
    ) {
      throw new ConflictError(
        `Cannot change delivery from ${previousDeliveryStatus} to ${data.status}`,
      );
    }

    if (
      data.quantity !== undefined &&
      !['PENDING', 'ASSIGNED'].includes(previousDeliveryStatus)
    ) {
      throw new ConflictError(
        'Delivery quantity cannot be changed after dispatch',
      );
    }

    if (
      data.quantity !== undefined &&
      await tx.stockOut.findUnique({ where: { deliveryId: id } })
    ) {
      throw new ConflictError(
        'Delivery quantity cannot be changed after dispatch',
      );
    }

    if (
      data.quantity !== undefined &&
      data.quantity > old.stockEntry.availableQuantity
    ) {
      throw new ConflictError(
        'Delivery quantity exceeds available stock',
      );
    }

    if (
      previousDeliveryStatus === 'FAILED' &&
      data.status === 'ASSIGNED'
    ) {
      const active = await tx.stockDelivery.count({
        where: {
          stockEntryId: old.stockEntryId,
          id: { not: id },
          status: { notIn: ['COMPLETED', 'FAILED'] },
        },
      });
      if (active) {
        throw new ConflictError(
          'This stock entry already has an active delivery',
        );
      }
    }

    const delivery = await tx.stockDelivery.update({
      where: { id },
      data: {
        ...data,
        ...(data.status === 'DELIVERED'
          ? { deliveredAt: new Date() }
          : {}),
      },
      include: { stockEntry: true },
    });

    let entry = old.stockEntry;
    let dispatchedQuantity = 0;

    if (
      data.status === 'IN_TRANSIT' &&
      previousDeliveryStatus !== 'IN_TRANSIT'
    ) {
      const existingStockOut =
        await tx.stockOut.findUnique({
          where: { deliveryId: id },
        });

      if (!existingStockOut) {
        const issued = await tx.stockEntry.updateMany({
          where: {
            id: old.stockEntryId,
            availableQuantity: { gte: delivery.quantity },
          },
          data: {
            availableQuantity: {
              decrement: delivery.quantity,
            },
          },
        });

        if (issued.count !== 1) {
          throw new ConflictError(
            'Insufficient available stock for dispatch',
          );
        }

        await tx.stockOut.create({
          data: {
            stockEntryId: old.stockEntryId,
            deliveryId: id,
            quantity: delivery.quantity,
            destination: delivery.destination,
            createdById: Number(userId),
            remarks: data.remarks || null,
          },
        });

        dispatchedQuantity = delivery.quantity;
      }
    }

    const remainingQuantity =
      old.stockEntry.availableQuantity - dispatchedQuantity;

    const newStockStatus = deliveryStockStatus[data.status]
      ? remainingQuantity > 0
        ? 'PROCESSING'
        : deliveryStockStatus[data.status]
      : null;

    if (
      newStockStatus &&
      old.stockEntry.status !== newStockStatus
    ) {
      entry = await tx.stockEntry.update({
        where: { id: old.stockEntryId },
        data: {
          status: newStockStatus,
          ...(newStockStatus === 'DELIVERED'
            ? { currentLocation: delivery.destination }
            : {}),
        },
      });

      await tx.stockTrackingEvent.create({
        data: {
          stockEntryId: entry.id,
          status: newStockStatus,
          location:
            newStockStatus === 'IN_TRANSIT'
              ? delivery.destination
              : entry.currentLocation || delivery.destination,
          remarks:
            data.remarks ||
            `Delivery ${delivery.deliveryNumber} marked ${newStockStatus.toLowerCase()}`,
          createdById: Number(userId),
        },
      });
    }

    if (dispatchedQuantity) {
      await recordActivity(
        tx,
        entry,
        userId,
        'STOCK_OUT',
        'LOGISTICS',
        old.stockEntry.status,
        entry.status,
        `${dispatchedQuantity} ${old.stockEntry.unit} dispatched to ${delivery.destination} via ${delivery.deliveryNumber}`,
      );
    }

    if (
      data.status &&
      data.status !== previousDeliveryStatus
    ) {
      await recordActivity(
        tx,
        entry,
        userId,
        `DELIVERY_${data.status}`,
        'LOGISTICS',
        old.stockEntry.status,
        entry.status,
        data.remarks ||
          `${delivery.deliveryNumber}: ${previousDeliveryStatus} → ${data.status}`,
      );
    } else {
      await recordActivity(
        tx,
        entry,
        userId,
        'DELIVERY_UPDATED',
        'LOGISTICS',
        entry.status,
        entry.status,
        data.remarks || delivery.deliveryNumber,
      );
    }

    return tx.stockDelivery.findUnique({
      where: { id },
      include: {
        stockEntry: true,
        stockOut: {
          include: { createdBy: person },
        },
      },
    });
  }, serializable);
}

export async function listStockOuts(q) {
  const where = {};

  if (q.from || q.to) {
    where.stockOutAt = {
      ...(q.from ? { gte: q.from } : {}),
      ...(q.to
        ? { lt: new Date(q.to.getTime() + 86400000) }
        : {}),
    };
  }

  if (q.search) {
    where.OR = [
      {
        stockEntry: {
          entryNumber: {
            contains: q.search,
            mode: 'insensitive',
          },
        },
      },
      {
        stockEntry: {
          invoiceNumber: {
            contains: q.search,
            mode: 'insensitive',
          },
        },
      },
      {
        stockEntry: {
          itemName: {
            contains: q.search,
            mode: 'insensitive',
          },
        },
      },
      {
        delivery: {
          deliveryNumber: {
            contains: q.search,
            mode: 'insensitive',
          },
        },
      },
      {
        destination: {
          contains: q.search,
          mode: 'insensitive',
        },
      },
    ];
  }

  const [data, total] = await prisma.$transaction([
    prisma.stockOut.findMany({
      where,
      orderBy: { stockOutAt: 'desc' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: {
        stockEntry: {
          select: {
            id: true,
            entryNumber: true,
            invoiceNumber: true,
            itemName: true,
            warehouse: true,
            unit: true,
            quantity: true,
            status: true,
          },
        },
        delivery: {
          select: {
            id: true,
            deliveryNumber: true,
            status: true,
          },
        },
        createdBy: person,
      },
    }),
    prisma.stockOut.count({ where }),
  ]);

  return paginationResult(data, total, q);
}

export async function listDeliveries(q) {
  const where = {};

  if (q.status) where.status = { in: q.status.split(',') };
  if (q.stockOut === 'false') {
    where.stockOut = { is: null };
  }
  if (q.stockOut === 'true') {
    where.stockOut = { isNot: null };
  }

  if (q.search) {
    where.OR = [
      {
        deliveryNumber: {
          contains: q.search,
          mode: 'insensitive',
        },
      },
      {
        destination: {
          contains: q.search,
          mode: 'insensitive',
        },
      },
      {
        receiverName: {
          contains: q.search,
          mode: 'insensitive',
        },
      },
      {
        trackingNumber: {
          contains: q.search,
          mode: 'insensitive',
        },
      },
      ...(/^\d+$/.test(q.search) && Number(q.search) <= 2147483647
        ? [{ id: Number(q.search) }]
        : []),
    ];
  }

  if (q.from || q.to) {
    where.deliveryDate = {
      ...(q.from ? { gte: q.from } : {}),
      ...(q.to
        ? { lt: new Date(q.to.getTime() + 86400000) }
        : {}),
    };
  }

  const [data, total] = await prisma.$transaction([
    prisma.stockDelivery.findMany({
      where,
      include: {
        stockEntry: { include: entryListInclude },
        stockOut: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
    prisma.stockDelivery.count({ where }),
  ]);

  return paginationResult(data, total, q);
}

export async function getDelivery(id) {
  const delivery = await prisma.stockDelivery.findUnique({
    where: { id },
    include: {
      stockEntry: { include: entryDetailInclude },
      stockOut: {
        include: { createdBy: person },
      },
    },
  });

  if (!delivery) throw new NotFoundError('Delivery not found');
  return delivery;
}

export async function operationsDashboard() {
  const [
    totalStockEntries,
    pendingStockEntries,
    completedStockEntries,
    stockSentToLogistics,
    recentStockEntries,
    recentActivities,
    stockOverview,
  ] = await prisma.$transaction([
    prisma.stockEntry.count(),
    prisma.stockEntry.count({
      where: { status: { in: ['PENDING', 'REJECTED'] } },
    }),
    prisma.stockEntry.count({
      where: { status: 'COMPLETED' },
    }),
    prisma.stockEntry.count({
      where: { transfers: { some: {} } },
    }),
    prisma.stockEntry.findMany({
      include: entryListInclude,
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.stockActivity.findMany({
      include: { performedBy: person },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.stockEntry.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
  ]);

  return {
    totalStockEntries,
    pendingStockEntries,
    completedStockEntries,
    stockSentToLogistics,
    recentStockEntries,
    recentActivities,
    stockOverview: stockOverview.map(row => ({
      status: row.status,
      count: row._count._all,
    })),
  };
}

export async function logisticsDashboard() {
  const [
    incomingStock,
    totalReceivedStock,
    pendingProcessing,
    inTransit,
    deliveredStock,
    pendingDeliveries,
    completedDeliveries,
    recentStock,
  ] = await prisma.$transaction([
    prisma.stockEntry.count({
      where: { status: 'SENT_TO_LOGISTICS' },
    }),
    prisma.stockEntry.count({
      where: { status: { in: acceptedStatuses } },
    }),
    prisma.stockEntry.count({
      where: { status: { in: receivedStatuses } },
    }),
    prisma.stockEntry.count({
      where: { status: 'IN_TRANSIT' },
    }),
    prisma.stockEntry.count({
      where: { status: { in: ['DELIVERED', 'COMPLETED'] } },
    }),
    prisma.stockDelivery.count({
      where: {
        status: { in: ['PENDING', 'ASSIGNED', 'IN_TRANSIT'] },
      },
    }),
    prisma.stockDelivery.count({
      where: { status: 'COMPLETED' },
    }),
    prisma.stockEntry.findMany({
      where: {
        status: {
          in: ['SENT_TO_LOGISTICS', ...acceptedStatuses],
        },
      },
      include: entryListInclude,
      orderBy: { updatedAt: 'desc' },
      take: 8,
    }),
  ]);

  return {
    incomingStock,
    totalReceivedStock,
    pendingProcessing,
    inTransit,
    deliveredStock,
    pendingDeliveries,
    completedDeliveries,
    recentStock,
  };
}

export async function stockReports() {
  const [entries, deliveries] = await prisma.$transaction([
    prisma.stockEntry.groupBy({
      by: ['status'],
      _count: { _all: true },
      _sum: { quantity: true },
    }),
    prisma.stockDelivery.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
  ]);

  return {
    entries: entries.map(row => ({
      status: row.status,
      count: row._count._all,
      quantity: row._sum.quantity || 0,
    })),
    deliveries: deliveries.map(row => ({
      status: row.status,
      count: row._count._all,
    })),
  };
}