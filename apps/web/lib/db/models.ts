import type { AnyPgDb } from "@of-fandom/db"
import { modelsTable } from "@of-fandom/db"
import { and, eq, gt, isNull } from "drizzle-orm"

// Common base for both NeonHttpDatabase (prod) and NodePgDatabase (tests)

export type ModelInsert = {
  slug: string
  name: string
  lab: string
  family: string
  status: "active" | "deprecated" | "retired"
  apiModelId?: string | null
  releaseDate?: string | null
  knowledgeCutoff?: string | null
  contextWindow?: number | null
  maxOutput?: number | null
  modalitiesIn?: string[]
  modalitiesOut?: string[]
  license?: "proprietary" | "open_weights"
  summary?: string | null
  summaryStatus?: "ai_draft" | "approved" | null
  announcementUrl?: string | null
  docsUrl?: string | null
  deprecationDate?: string | null
  retirementDate?: string | null
  migrationTargetSlug?: string | null
  lifecycleSourceUrl?: string | null
}

export type ModelUpdate = Partial<Omit<ModelInsert, "slug">>

export type ListModelsOptions = {
  limit: number
  cursor?: string | null
  status?: "active" | "deprecated" | "retired"
  lab?: string
  license?: "proprietary" | "open_weights"
}

export type ListModelsResult = {
  models: (typeof modelsTable.$inferSelect)[]
  nextCursor: string | null
}

export async function createModel(db: AnyPgDb, input: ModelInsert) {
  const [model] = await db.insert(modelsTable).values(input).returning()
  if (!model) throw new Error("createModel: no rows returned")
  return model
}

export async function getModelBySlug(db: AnyPgDb, slug: string) {
  const [model] = await db
    .select()
    .from(modelsTable)
    .where(and(eq(modelsTable.slug, slug), isNull(modelsTable.deletedAt)))
    .limit(1)
  return model ?? null
}

export async function updateModel(db: AnyPgDb, id: string, patch: ModelUpdate) {
  const [updated] = await db
    .update(modelsTable)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(modelsTable.id, id))
    .returning()
  if (!updated) throw new Error("updateModel: no rows returned")
  return updated
}

export async function softDeleteModel(db: AnyPgDb, slug: string): Promise<boolean> {
  const [existing] = await db
    .select({ id: modelsTable.id })
    .from(modelsTable)
    .where(and(eq(modelsTable.slug, slug), isNull(modelsTable.deletedAt)))
    .limit(1)

  if (!existing) return false

  await db.update(modelsTable).set({ deletedAt: new Date() }).where(eq(modelsTable.id, existing.id))

  return true
}

export async function listModels(
  db: AnyPgDb,
  options: ListModelsOptions,
): Promise<ListModelsResult> {
  const { limit, cursor, status, lab, license } = options

  const conditions = [isNull(modelsTable.deletedAt)]
  if (status) conditions.push(eq(modelsTable.status, status))
  if (lab) conditions.push(eq(modelsTable.lab, lab))
  if (license) conditions.push(eq(modelsTable.license, license))
  if (cursor) conditions.push(gt(modelsTable.id, cursor))

  const rows = await db
    .select()
    .from(modelsTable)
    .where(and(...conditions))
    .orderBy(modelsTable.id)
    .limit(limit + 1)

  const hasMore = rows.length > limit
  const models = hasMore ? rows.slice(0, limit) : rows
  const lastModel = models[models.length - 1]
  const nextCursor = hasMore && lastModel ? lastModel.id : null

  return { models, nextCursor }
}

export async function listAiDraftModels(db: AnyPgDb) {
  return db
    .select()
    .from(modelsTable)
    .where(and(isNull(modelsTable.deletedAt), eq(modelsTable.summaryStatus, "ai_draft")))
    .orderBy(modelsTable.createdAt)
}

export async function approveSummaryDraft(db: AnyPgDb, id: string) {
  const [updated] = await db
    .update(modelsTable)
    .set({ summaryStatus: "approved", updatedAt: new Date() })
    .where(eq(modelsTable.id, id))
    .returning()
  if (!updated) throw new Error("approveSummaryDraft: no rows returned")
  return updated
}
