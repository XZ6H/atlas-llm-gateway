CREATE INDEX IF NOT EXISTS "request_logs_user_created_idx" ON "request_logs" ("user_id", "created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "request_logs_apikey_created_idx" ON "request_logs" ("api_key_id", "created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "api_keys_user_idx" ON "atlas_api_keys" ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "credentials_user_idx" ON "provider_credentials" ("user_id");
