CREATE TYPE "public"."bio_draft_status" AS ENUM('ai_draft', 'approved');--> statement-breakpoint
ALTER TABLE "creators" ADD COLUMN "bio_draft_status" "bio_draft_status";