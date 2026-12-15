-- CreateTable
CREATE TABLE "Delivery" (
    "id" SERIAL NOT NULL,
    "shipmentId" INTEGER NOT NULL,
    "deliveryPerson" TEXT NOT NULL,
    "deliveryPhone" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expectedDate" TIMESTAMP(3),
    "deliveredDate" TIMESTAMP(3),
    "deliveryAddress" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Delivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Delivery_shipmentId_key" ON "Delivery"("shipmentId");
