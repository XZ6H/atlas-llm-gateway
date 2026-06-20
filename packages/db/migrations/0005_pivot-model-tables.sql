CREATE TYPE "public"."model_license" AS ENUM('proprietary', 'open_weights');--> statement-breakpoint
CREATE TYPE "public"."model_status" AS ENUM('active', 'deprecated', 'retired');--> statement-breakpoint
CREATE TYPE "public"."summary_status" AS ENUM('ai_draft', 'approved');--> statement-breakpoint
CREATE TYPE "public"."fact_category" AS ENUM('changelog', 'capability', 'trivia');--> statement-breakpoint
CREATE TABLE "models" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(100) NOT NULL,
	"name" varchar(150) NOT NULL,
	"api_model_id" varchar(150),
	"lab" varchar(100) NOT NULL,
	"family" varchar(100) NOT NULL,
	"status" "model_status" DEFAULT 'active' NOT NULL,
	"release_date" date,
	"knowledge_cutoff" varchar(50),
	"context_window" integer,
	"max_output" integer,
	"modalities_in" text[] DEFAULT '{"text"}' NOT NULL,
	"modalities_out" text[] DEFAULT '{"text"}' NOT NULL,
	"license" "model_license" DEFAULT 'proprietary' NOT NULL,
	"summary" text,
	"summary_status" "summary_status",
	"announcement_url" text,
	"docs_url" text,
	"deprecation_date" date,
	"retirement_date" date,
	"migration_target_slug" varchar(100),
	"lifecycle_source_url" text,
	"last_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "models_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "pricing_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"model_id" uuid NOT NULL,
	"input_per_mtok" numeric(10, 4) NOT NULL,
	"output_per_mtok" numeric(10, 4) NOT NULL,
	"cached_input_per_mtok" numeric(10, 4),
	"effective_date" date NOT NULL,
	"source_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "benchmark_scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"model_id" uuid NOT NULL,
	"benchmark" varchar(100) NOT NULL,
	"score" numeric(6, 2) NOT NULL,
	"max_score" numeric(6, 2) DEFAULT '100' NOT NULL,
	"self_reported" boolean DEFAULT true NOT NULL,
	"source_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "model_facts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"model_id" uuid NOT NULL,
	"fact" text NOT NULL,
	"category" "fact_category" DEFAULT 'trivia' NOT NULL,
	"source_url" text NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "news_articles" ADD COLUMN "model_id" uuid;--> statement-breakpoint
ALTER TABLE "pricing_snapshots" ADD CONSTRAINT "pricing_snapshots_model_id_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."models"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "benchmark_scores" ADD CONSTRAINT "benchmark_scores_model_id_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."models"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "model_facts" ADD CONSTRAINT "model_facts_model_id_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."models"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_articles" ADD CONSTRAINT "news_articles_model_id_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."models"("id") ON DELETE no action ON UPDATE no action;