-- Payments round 3 (2026-11-21), to match the web app's money model:
--  * a charge can be part paid (paid_amount) and a payment can cover several months at once,
--  * every payment received is a transaction with a reference (the receipt and the payment history),
--  * only the card method for now (cash, transfer and Bit / PayBox come later).

-- payment_method: card only. Every existing value becomes card (null stays null).
CREATE TYPE "payment_method_new" AS ENUM ('card');
ALTER TABLE "apartments" ALTER COLUMN "payment_method" TYPE "payment_method_new"
  USING (CASE WHEN "payment_method" IS NULL THEN NULL ELSE 'card' END)::"payment_method_new";
ALTER TABLE "building_payment_settings" ALTER COLUMN "default_method" TYPE "payment_method_new"
  USING (CASE WHEN "default_method" IS NULL THEN NULL ELSE 'card' END)::"payment_method_new";
ALTER TABLE "payments" ALTER COLUMN "method" TYPE "payment_method_new"
  USING (CASE WHEN "method" IS NULL THEN NULL ELSE 'card' END)::"payment_method_new";
DROP TYPE "payment_method";
ALTER TYPE "payment_method_new" RENAME TO "payment_method";

-- payments: how much of the charge has been paid. status = paid exactly when paid_amount >= amount.
ALTER TABLE "payments" ADD COLUMN "paid_amount" INTEGER NOT NULL DEFAULT 0;
UPDATE "payments" SET "paid_amount" = "amount" WHERE "status" = 'paid';

-- One row per payment received (a month, part of a month, or several months at once).
CREATE TABLE "payment_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "building_id" UUID NOT NULL,
    "apartment_id" INTEGER,
    "apartment_number" SMALLINT NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" "payment_method",
    "reference" TEXT NOT NULL,
    "paid_by" UUID,
    "confirmed_by" UUID,
    "confirmation" "payment_confirmation",
    "provider" TEXT,
    "external_ref" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
);

-- Which charges a transaction paid, and how much of each.
CREATE TABLE "payment_transaction_items" (
    "id" SERIAL NOT NULL,
    "transaction_id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    CONSTRAINT "payment_transaction_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "payment_transactions_reference_key" ON "payment_transactions"("reference");
CREATE INDEX "payment_transactions_building_id_created_at_idx" ON "payment_transactions"("building_id", "created_at");
CREATE INDEX "payment_transactions_apartment_id_idx" ON "payment_transactions"("apartment_id");
CREATE INDEX "payment_transaction_items_transaction_id_idx" ON "payment_transaction_items"("transaction_id");
CREATE INDEX "payment_transaction_items_payment_id_idx" ON "payment_transaction_items"("payment_id");

ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_apartment_id_fkey" FOREIGN KEY ("apartment_id") REFERENCES "apartments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_paid_by_fkey" FOREIGN KEY ("paid_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_confirmed_by_fkey" FOREIGN KEY ("confirmed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payment_transaction_items" ADD CONSTRAINT "payment_transaction_items_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_transaction_items" ADD CONSTRAINT "payment_transaction_items_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: every charge already paid becomes one transaction (same id as the charge, reference LEGACY-<id>).
INSERT INTO "payment_transactions" ("id", "building_id", "apartment_id", "apartment_number", "amount", "method", "reference", "paid_by", "confirmed_by", "confirmation", "provider", "external_ref", "created_at")
  SELECT "id", "building_id", "apartment_id", "apartment_number", "amount", "method", 'LEGACY-' || "id", "paid_by", "confirmed_by", "confirmation", "provider", "external_ref", COALESCE("paid_at", "created_at")
  FROM "payments" WHERE "status" = 'paid';
INSERT INTO "payment_transaction_items" ("transaction_id", "payment_id", "amount")
  SELECT "id", "id", "amount" FROM "payments" WHERE "status" = 'paid';
