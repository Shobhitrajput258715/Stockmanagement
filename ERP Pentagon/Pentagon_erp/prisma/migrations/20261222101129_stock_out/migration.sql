ALTER TABLE "StockDelivery" ADD COLUMN IF NOT EXISTS "quantity" INTEGER;

UPDATE "StockDelivery" AS delivery
SET "quantity" = COALESCE(
  (SELECT stock_out."quantity"
   FROM "StockOut" AS stock_out
   WHERE stock_out."deliveryId" = delivery."id"),
  entry."quantity"
)
FROM "StockEntry" AS entry
WHERE entry."id" = delivery."stockEntryId"
  AND delivery."quantity" IS NULL;

ALTER TABLE "StockDelivery" ALTER COLUMN "quantity" SET NOT NULL;

UPDATE "StockEntry" AS entry
SET "availableQuantity" = entry."quantity"
WHERE entry."availableQuantity" = 0
  AND entry."status" IN (
    'PENDING', 'SENT_TO_LOGISTICS', 'RECEIVED', 'REJECTED', 'PROCESSING'
  )
  AND NOT EXISTS (
    SELECT 1 FROM "StockOut" AS stock_out
    WHERE stock_out."stockEntryId" = entry."id"
  );

DROP INDEX IF EXISTS "StockOut_stockEntryId_key";
CREATE INDEX IF NOT EXISTS "StockOut_stockEntryId_idx"
  ON "StockOut"("stockEntryId");