import type { AnyPgDb } from "@of-fandom/db"
import { benchmarksTable } from "@of-fandom/db"
import { desc, eq } from "drizzle-orm"

export type BenchmarkInsert = {
  modelId: string
  benchmark: string
  score: string
  maxScore?: string
  selfReported?: boolean
  sourceUrl: string
}

export async function addBenchmarkScore(db: AnyPgDb, input: BenchmarkInsert) {
  const [record] = await db.insert(benchmarksTable).values(input).returning()
  if (!record) throw new Error("addBenchmarkScore: no rows returned")
  return record
}

export async function getBenchmarksForModel(db: AnyPgDb, modelId: string) {
  return db
    .select()
    .from(benchmarksTable)
    .where(eq(benchmarksTable.modelId, modelId))
    .orderBy(desc(benchmarksTable.score))
}
