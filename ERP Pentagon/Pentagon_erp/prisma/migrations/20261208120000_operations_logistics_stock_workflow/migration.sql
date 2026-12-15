CREATE TYPE "StockWorkflowStatus" AS ENUM (
  'PENDING',
  'SENT_TO_LOGISTICS',
  'RECEIVED',
  'REJECTED',
  'PROCESSING',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED'
);

CREATE TYPE "StockDeliveryStatus" AS ENUM (
  'PENDING',
  'ASSIGNED',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED',
  'FAILED'
);

CREATE TABLE "StockEntry" (
  "id" SERIAL NOT NULL,
  "entryNumber" TEXT NOT NULL,
  "invoiceNumber" TEXT NOT NULL,
  "invoiceKey" TEXT NOT NULL,
  "invoiceDate" TIMESTAMP(3),
  "supplierName" TEXT NOT NULL,
  "supplierContact" TEXT,
  "itemName" TEXT NOT NULL,
  "itemDescription" TEXT,
  "category" TEXT,
  "quantity" INTEGER NOT NULL,
  "unit" TEXT NOT NULL,
  "unitPrice" DECIMAL(12,2),
  "totalAmount" DECIMAL(12,2),
  "warehouse" TEXT NOT NULL,
  "receivedDate" TIMESTAMP(3),
  "remarks" TEXT,
  "currentLocation" TEXT,
  "status" "StockWorkflowStatus" NOT NULL DEFAULT 'PENDING',
  "createdById" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StockEntry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StockInvoiceDocument" (
  "id" SERIAL NOT NULL,
  "stockEntryId" INTEGER NOT NULL,
  "fileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "size" INTEGER NOT NULL,
  "content" BYTEA NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockInvoiceDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StockTransfer" (
  "id" SERIAL NOT NULL,
  "stockEntryId" INTEGER NOT NULL,
  "sentById" INTEGER NOT NULL,
  "transferAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "remarks" TEXT,
  CONSTRAINT "StockTransfer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StockReceipt" (
  "id" SERIAL NOT NULL,
  "stockEntryId" INTEGER NOT NULL,
  "receivedById" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "remarks" TEXT,
  CONSTRAINT "StockReceipt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StockTrackingEvent" (
  "id" SERIAL NOT NULL,
  "stockEntryId" INTEGER NOT NULL,
  "status" "StockWorkflowStatus" NOT NULL,
  "location" TEXT NOT NULL,
  "remarks" TEXT,
  "createdById" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockTrackingEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StockDelivery" (
  "id" SERIAL NOT NULL,
  "deliveryNumber" TEXT NOT NULL,
  "stockEntryId" INTEGER NOT NULL,
  "deliveryDate" TIMESTAMP(3) NOT NULL,
  "destination" TEXT NOT NULL,
  "receiverName" TEXT NOT NULL,
  "receiverContact" TEXT,
  "transportDetails" TEXT,
  "trackingNumber" TEXT,
  "remarks" TEXT,
  "status" "StockDeliveryStatus" NOT NULL DEFAULT 'PENDING',
  "createdById" INTEGER NOT NULL,
  "deliveredAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StockDelivery_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StockActivity" (
  "id" SERIAL NOT NULL,
  "stockEntryId" INTEGER NOT NULL,
  "invoiceNumber" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "module" TEXT NOT NULL,
  "previousStatus" TEXT,
  "newStatus" TEXT,
  "performedById" INTEGER NOT NULL,
  "remarks" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockActivity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "StockEntry_entryNumber_key" ON "StockEntry"("entryNumber");
CREATE UNIQUE INDEX "StockEntry_invoiceKey_key" ON "StockEntry"("invoiceKey");
CREATE INDEX "StockEntry_status_createdAt_idx" ON "StockEntry"("status", "createdAt");
CREATE INDEX "StockEntry_supplierName_idx" ON "StockEntry"("supplierName");
CREATE INDEX "StockEntry_itemName_idx" ON "StockEntry"("itemName");
CREATE INDEX "StockEntry_invoiceDate_idx" ON "StockEntry"("invoiceDate");
CREATE INDEX "StockEntry_receivedDate_idx" ON "StockEntry"("receivedDate");

CREATE UNIQUE INDEX "StockInvoiceDocument_stockEntryId_key" ON "StockInvoiceDocument"("stockEntryId");
CREATE INDEX "StockTransfer_stockEntryId_transferAt_idx" ON "StockTransfer"("stockEntryId", "transferAt");
CREATE INDEX "StockReceipt_stockEntryId_receivedAt_idx" ON "StockReceipt"("stockEntryId", "receivedAt");
CREATE INDEX "StockTrackingEvent_stockEntryId_createdAt_idx" ON "StockTrackingEvent"("stockEntryId", "createdAt");
CREATE INDEX "StockTrackingEvent_status_createdAt_idx" ON "StockTrackingEvent"("status", "createdAt");
CREATE UNIQUE INDEX "StockDelivery_deliveryNumber_key" ON "StockDelivery"("deliveryNumber");
CREATE INDEX "StockDelivery_stockEntryId_status_idx" ON "StockDelivery"("stockEntryId", "status");
CREATE INDEX "StockDelivery_status_deliveryDate_idx" ON "StockDelivery"("status", "deliveryDate");
CREATE INDEX "StockDelivery_trackingNumber_idx" ON "StockDelivery"("trackingNumber");
CREATE INDEX "StockActivity_stockEntryId_createdAt_idx" ON "StockActivity"("stockEntryId", "createdAt");
CREATE INDEX "StockActivity_module_createdAt_idx" ON "StockActivity"("module", "createdAt");

ALTER TABLE "StockEntry" ADD CONSTRAINT "StockEntry_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockInvoiceDocument" ADD CONSTRAINT "StockInvoiceDocument_stockEntryId_fkey"
  FOREIGN KEY ("stockEntryId") REFERENCES "StockEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_stockEntryId_fkey"
  FOREIGN KEY ("stockEntryId") REFERENCES "StockEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_sentById_fkey"
  FOREIGN KEY ("sentById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockReceipt" ADD CONSTRAINT "StockReceipt_stockEntryId_fkey"
  FOREIGN KEY ("stockEntryId") REFERENCES "StockEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockReceipt" ADD CONSTRAINT "StockReceipt_receivedById_fkey"
  FOREIGN KEY ("receivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockTrackingEvent" ADD CONSTRAINT "StockTrackingEvent_stockEntryId_fkey"
  FOREIGN KEY ("stockEntryId") REFERENCES "StockEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockTrackingEvent" ADD CONSTRAINT "StockTrackingEvent_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockDelivery" ADD CONSTRAINT "StockDelivery_stockEntryId_fkey"
  FOREIGN KEY ("stockEntryId") REFERENCES "StockEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockDelivery" ADD CONSTRAINT "StockDelivery_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockActivity" ADD CONSTRAINT "StockActivity_stockEntryId_fkey"
  FOREIGN KEY ("stockEntryId") REFERENCES "StockEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockActivity" ADD CONSTRAINT "StockActivity_performedById_fkey"
  FOREIGN KEY ("performedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
