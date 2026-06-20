import { runNewsIngest } from "@/lib/pipeline/news-ingest"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { logger, schedules } from "@trigger.dev/sdk/v3"

/**
 * Daily news ingest:
 * 1. Fetch articles from NewsAPI matching active-creator stage names
 * 2. Tag each article to models + assign sentiment via Claude
 * 3. Insert tagged articles (confidence >= 0.7) into news_articles, deduped by url
 *
 * Runs every day at 06:00 UTC. Core logic lives in lib/pipeline/news-ingest.ts.
 */
export const dailyNewsIngest = schedules.task({
  id: "daily-news-ingest",
  cron: "0 6 * * *",
  maxDuration: 600,
  run: async (payload) => {
    logger.info("Starting daily news ingest", { timestamp: payload.timestamp })

    const db = getDb() as unknown as AnyPgDb
    const result = await runNewsIngest(db, {
      newsApiKey: process.env.NEWS_API_KEY ?? "",
      anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
    })

    if (result.skipped) logger.warn("Skipped news ingest", { reason: result.reason })
    else
      logger.info("News ingest complete", {
        processed: result.processed,
        tagged: result.tagged,
        inserted: result.inserted,
      })

    return result
  },
})
