ALTER TABLE "referrals" ADD COLUMN "id_lama" text;--> statement-breakpoint
ALTER TABLE "schedules" ADD COLUMN "selesai_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "schedules" ADD COLUMN "id_lama" text;--> statement-breakpoint
CREATE UNIQUE INDEX "referrals_id_lama_idx" ON "referrals" USING btree ("id_lama");--> statement-breakpoint
CREATE UNIQUE INDEX "schedules_id_lama_idx" ON "schedules" USING btree ("id_lama");--> statement-breakpoint
CREATE UNIQUE INDEX "s121_id_lama_idx" ON "sessions_121" USING btree ("id_lama");