-- Fork Perú — botones del recordatorio (spec 903) y aviso por cada fecha.
-- IDEMPOTENTE, como la 0000.
--
-- `scheduled_for` es la hora de la cita cuando salió el aviso. Entra en la
-- clave única: así una cita que se mueve vuelve a recibir su recordatorio.
ALTER TABLE "booking_reminder" ADD COLUMN IF NOT EXISTS "scheduled_for" timestamp;--> statement-breakpoint
ALTER TABLE "booking_reminder" ADD COLUMN IF NOT EXISTS "response" text;--> statement-breakpoint
ALTER TABLE "booking_reminder" ADD COLUMN IF NOT EXISTS "responded_at" timestamp;--> statement-breakpoint
UPDATE "booking_reminder" r SET "scheduled_for" = b."scheduled_at" FROM "booking" b WHERE b."id" = r."booking_id" AND r."scheduled_for" IS NULL;--> statement-breakpoint
ALTER TABLE "booking_reminder" ALTER COLUMN "scheduled_for" SET NOT NULL;--> statement-breakpoint
DROP INDEX IF EXISTS "booking_reminder_booking_hours_uq";--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "booking_reminder_booking_hours_when_uq" ON "booking_reminder" USING btree ("booking_id","hours_before","scheduled_for");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "booking_reminder_message_idx" ON "booking_reminder" USING btree ("message_id");
