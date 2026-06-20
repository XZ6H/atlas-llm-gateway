CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "models_name_trgm_idx" ON "models" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "models_family_trgm_idx" ON "models" USING gin ("family" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "models_lab_trgm_idx" ON "models" USING gin ("lab" gin_trgm_ops);
