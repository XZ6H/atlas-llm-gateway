ALTER TABLE "creators" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "creator_socials" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "creator_earnings" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "trivia_questions" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "creator_trivia" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "creators" CASCADE;--> statement-breakpoint
DROP TABLE "creator_socials" CASCADE;--> statement-breakpoint
DROP TABLE "creator_earnings" CASCADE;--> statement-breakpoint
DROP TABLE "trivia_questions" CASCADE;--> statement-breakpoint
DROP TABLE "creator_trivia" CASCADE;--> statement-breakpoint
ALTER TABLE "news_articles" DROP CONSTRAINT IF EXISTS "news_articles_creator_id_creators_id_fk";
--> statement-breakpoint
ALTER TABLE "news_articles" DROP COLUMN "creator_id";--> statement-breakpoint
DROP TYPE "public"."bio_draft_status";--> statement-breakpoint
DROP TYPE "public"."creator_status";--> statement-breakpoint
DROP TYPE "public"."social_platform";--> statement-breakpoint
DROP TYPE "public"."earnings_period";--> statement-breakpoint
DROP TYPE "public"."trivia_difficulty";