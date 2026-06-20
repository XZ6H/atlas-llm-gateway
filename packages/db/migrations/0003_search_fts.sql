CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "creators_stage_name_trgm_idx" ON "creators" USING gin ("stage_name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "creators_real_name_trgm_idx" ON "creators" USING gin ("real_name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "news_title_trgm_idx" ON "news_articles" USING gin ("title" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "news_fts_idx" ON "news_articles" USING gin (to_tsvector('english', "title" || ' ' || coalesce("summary", '')));
