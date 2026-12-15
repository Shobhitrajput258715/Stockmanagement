ALTER TABLE "orders" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'PENDING';
CREATE TABLE "ProofOfDelivery" (
 "id" SERIAL PRIMARY KEY, "deliveryId" INTEGER NOT NULL UNIQUE REFERENCES "Delivery"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "receiverName" TEXT NOT NULL, "receiverPhone" TEXT NOT NULL, "confirmedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "confirmed" BOOLEAN NOT NULL DEFAULT true, "signature" BYTEA NOT NULL, "signatureMime" TEXT NOT NULL,
 "photograph" BYTEA NOT NULL, "photographMime" TEXT NOT NULL, "remarks" TEXT, "status" TEXT NOT NULL DEFAULT 'CONFIRMED', "createdById" INTEGER NOT NULL
);
CREATE TABLE "LogisticsReturn" (
 "id" SERIAL PRIMARY KEY, "orderId" INTEGER NOT NULL REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "shipmentId" INTEGER NOT NULL REFERENCES "Shipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "orderItemId" INTEGER NOT NULL REFERENCES "order_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "quantity" INTEGER NOT NULL CHECK ("quantity" > 0), "reason" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'PENDING',
 "createdById" INTEGER NOT NULL, "reviewedById" INTEGER, "remarks" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "LogisticsReturn_orderId_idx" ON "LogisticsReturn"("orderId");
CREATE INDEX "LogisticsReturn_shipmentId_idx" ON "LogisticsReturn"("shipmentId");
CREATE INDEX "LogisticsReturn_orderItemId_idx" ON "LogisticsReturn"("orderItemId");

-- Existing orphan rows remain intact. Validate separately after reconciliation.
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
