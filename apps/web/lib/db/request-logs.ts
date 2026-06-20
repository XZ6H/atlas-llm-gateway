import type { AnyPgDb } from "@of-fandom/db"
import { requestLogsTable } from "@of-fandom/db"
import { and, desc, eq, gte, sql } from "drizzle-orm"

export type RequestLogInsert = {
  userId: string
  apiKeyId: string | null
  provider: string
  model: string
  promptTokens?: number
  completionTokens?: number
  cachedTokens?: number
  costUsd: number
  latencyMs: number
  status: number
  streamed?: boolean
}

export async function insertRequestLog(db: AnyPgDb, input: RequestLogInsert) {
  const [row] = await db
    .insert(requestLogsTable)
    .values({
      userId: input.userId,
      apiKeyId: input.apiKeyId,
      provider: input.provider,
      model: input.model,
      promptTokens: input.promptTokens ?? 0,
      completionTokens: input.completionTokens ?? 0,
      cachedTokens: input.cachedTokens ?? 0,
      costUsd: input.costUsd.toFixed(6),
      latencyMs: input.latencyMs,
      status: input.status,
      streamed: input.streamed ? 1 : 0,
    })
    .returning()
  if (!row) throw new Error("insertRequestLog: no rows returned")
  return row
}

function startOfUtcMonth(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
}

/** Successful logged requests this calendar month for a user (for plan quota). */
export async function monthlyRequestCount(db: AnyPgDb, userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(requestLogsTable)
    .where(
      and(eq(requestLogsTable.userId, userId), gte(requestLogsTable.createdAt, startOfUtcMonth())),
    )
  return row?.count ?? 0
}

/** USD spent this calendar month on a given Atlas key (for per-key budgets). */
export async function monthlySpendForApiKey(db: AnyPgDb, apiKeyId: string): Promise<number> {
  const [row] = await db
    .select({ total: sql<string>`coalesce(sum(${requestLogsTable.costUsd}), 0)` })
    .from(requestLogsTable)
    .where(
      and(
        eq(requestLogsTable.apiKeyId, apiKeyId),
        gte(requestLogsTable.createdAt, startOfUtcMonth()),
      ),
    )
  return Number(row?.total ?? 0)
}

export async function recentLogs(db: AnyPgDb, userId: string, limit = 100) {
  return db
    .select()
    .from(requestLogsTable)
    .where(eq(requestLogsTable.userId, userId))
    .orderBy(desc(requestLogsTable.createdAt))
    .limit(limit)
}

export type SpendSummary = {
  totalCostUsd: number
  totalRequests: number
  totalTokens: number
}

/** Headline numbers for the current calendar month. */
export async function monthlySummary(db: AnyPgDb, userId: string): Promise<SpendSummary> {
  const [row] = await db
    .select({
      cost: sql<string>`coalesce(sum(${requestLogsTable.costUsd}), 0)`,
      requests: sql<number>`count(*)::int`,
      tokens: sql<number>`coalesce(sum(${requestLogsTable.promptTokens} + ${requestLogsTable.completionTokens}), 0)::int`,
    })
    .from(requestLogsTable)
    .where(
      and(eq(requestLogsTable.userId, userId), gte(requestLogsTable.createdAt, startOfUtcMonth())),
    )
  return {
    totalCostUsd: Number(row?.cost ?? 0),
    totalRequests: row?.requests ?? 0,
    totalTokens: row?.tokens ?? 0,
  }
}

/** Daily spend for the last `days` days (oldest first). */
export async function spendByDay(db: AnyPgDb, userId: string, days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  const rows = await db
    .select({
      day: sql<string>`to_char(${requestLogsTable.createdAt}, 'YYYY-MM-DD')`,
      cost: sql<string>`coalesce(sum(${requestLogsTable.costUsd}), 0)`,
      requests: sql<number>`count(*)::int`,
    })
    .from(requestLogsTable)
    .where(and(eq(requestLogsTable.userId, userId), gte(requestLogsTable.createdAt, since)))
    .groupBy(sql`1`)
    .orderBy(sql`1`)
  return rows.map((r) => ({ day: r.day, costUsd: Number(r.cost), requests: r.requests }))
}

/** Spend grouped by model this calendar month (highest spend first). */
export async function spendByModel(db: AnyPgDb, userId: string) {
  const rows = await db
    .select({
      model: requestLogsTable.model,
      provider: requestLogsTable.provider,
      cost: sql<string>`coalesce(sum(${requestLogsTable.costUsd}), 0)`,
      requests: sql<number>`count(*)::int`,
    })
    .from(requestLogsTable)
    .where(
      and(eq(requestLogsTable.userId, userId), gte(requestLogsTable.createdAt, startOfUtcMonth())),
    )
    .groupBy(requestLogsTable.model, requestLogsTable.provider)
    .orderBy(desc(sql`sum(${requestLogsTable.costUsd})`))
  return rows.map((r) => ({
    model: r.model,
    provider: r.provider,
    costUsd: Number(r.cost),
    requests: r.requests,
  }))
}
