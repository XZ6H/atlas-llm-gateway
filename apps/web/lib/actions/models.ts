"use server"

import { addBenchmarkScore } from "@/lib/db/benchmarks"
import { approveSummaryDraft, createModel, updateModel } from "@/lib/db/models"
import { addPricingSnapshot } from "@/lib/db/pricing"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

// Empty string from form inputs → undefined so .optional() can handle it
const emptyToUndefined = z.preprocess((v) => (v === "" ? undefined : v), z.unknown())
const optionalUrl = emptyToUndefined.pipe(z.string().url().optional())
const optionalInt = (min: number, max: number) =>
  emptyToUndefined.pipe(z.coerce.number().int().min(min).max(max).optional())
const optionalDecimal = (min: number, max: number) =>
  emptyToUndefined.pipe(z.coerce.number().min(min).max(max).optional())
const optionalDate = emptyToUndefined.pipe(z.string().date().optional())

const ModelFormSchema = z.object({
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9.-]+$/, "Slug must be lowercase letters, numbers, dots, and hyphens only"),
  name: z.string().min(1).max(150),
  apiModelId: emptyToUndefined.pipe(z.string().max(150).optional()),
  lab: z.string().min(1).max(100),
  family: z.string().min(1).max(100),
  status: z.enum(["active", "deprecated", "retired"]).default("active"),
  releaseDate: optionalDate,
  knowledgeCutoff: emptyToUndefined.pipe(z.string().max(50).optional()),
  contextWindow: optionalInt(1, 100_000_000),
  maxOutput: optionalInt(1, 100_000_000),
  license: z.enum(["proprietary", "open_weights"]).default("proprietary"),
  summary: emptyToUndefined.pipe(z.string().max(5000).optional()),
  announcementUrl: optionalUrl,
  docsUrl: optionalUrl,
  deprecationDate: optionalDate,
  retirementDate: optionalDate,
  migrationTargetSlug: emptyToUndefined.pipe(z.string().max(100).optional()),
  lifecycleSourceUrl: optionalUrl,
  // Optional first pricing snapshot
  pricingInputPerMtok: optionalDecimal(0, 999_999),
  pricingOutputPerMtok: optionalDecimal(0, 999_999),
  pricingSourceUrl: optionalUrl,
  pricingEffectiveDate: optionalDate,
})

export type ModelFormState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
}

export async function createModelAction(
  _prev: ModelFormState,
  formData: FormData,
): Promise<ModelFormState> {
  const raw = Object.fromEntries(formData.entries())
  const parsed = ModelFormSchema.safeParse(raw)

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    }
  }

  const {
    pricingInputPerMtok,
    pricingOutputPerMtok,
    pricingSourceUrl,
    pricingEffectiveDate,
    ...fields
  } = parsed.data

  const db = getDb() as unknown as AnyPgDb

  let modelId: string
  try {
    const model = await createModel(db, {
      slug: fields.slug,
      name: fields.name,
      lab: fields.lab,
      family: fields.family,
      status: fields.status,
      license: fields.license,
      apiModelId: fields.apiModelId ?? null,
      releaseDate: fields.releaseDate ?? null,
      knowledgeCutoff: fields.knowledgeCutoff ?? null,
      contextWindow: fields.contextWindow ?? null,
      maxOutput: fields.maxOutput ?? null,
      summary: fields.summary ?? null,
      announcementUrl: fields.announcementUrl ?? null,
      docsUrl: fields.docsUrl ?? null,
      deprecationDate: fields.deprecationDate ?? null,
      retirementDate: fields.retirementDate ?? null,
      migrationTargetSlug: fields.migrationTargetSlug ?? null,
      lifecycleSourceUrl: fields.lifecycleSourceUrl ?? null,
    })
    if (!model) throw new Error("Insert returned no rows")
    modelId = model.id
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.includes("unique") || msg.includes("duplicate")) {
      return { error: `A model with slug "${fields.slug}" already exists.` }
    }
    return { error: `Failed to create model: ${msg}` }
  }

  // Optional pricing snapshot — enforce source URL requirement
  if (pricingInputPerMtok != null || pricingOutputPerMtok != null) {
    if (pricingInputPerMtok == null || pricingOutputPerMtok == null || !pricingSourceUrl) {
      return { error: "Pricing requires input price, output price, and a source URL." }
    }
    try {
      await addPricingSnapshot(db, {
        modelId,
        inputPerMtok: String(pricingInputPerMtok),
        outputPerMtok: String(pricingOutputPerMtok),
        effectiveDate: pricingEffectiveDate ?? new Date().toISOString().slice(0, 10),
        sourceUrl: pricingSourceUrl,
      })
    } catch (err: unknown) {
      return {
        error: `Model saved but pricing failed: ${err instanceof Error ? err.message : String(err)}`,
      }
    }
  }

  revalidatePath("/models")
  revalidatePath(`/models/${fields.slug}`)
  revalidatePath("/leaderboard")
  redirect(`/models/${fields.slug}`)
}

// ─── updateModelAction ────────────────────────────────────────────────────────

const UpdateModelSchema = ModelFormSchema.omit({
  pricingInputPerMtok: true,
  pricingOutputPerMtok: true,
  pricingSourceUrl: true,
  pricingEffectiveDate: true,
}).extend({
  id: z.string().uuid(),
})

export type UpdateModelFormState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
}

export async function updateModelAction(
  _prev: UpdateModelFormState,
  formData: FormData,
): Promise<UpdateModelFormState> {
  const raw = Object.fromEntries(formData.entries())
  const parsed = UpdateModelSchema.safeParse(raw)

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> }
  }

  const { id, slug, ...rest } = parsed.data
  const db = getDb() as unknown as AnyPgDb

  try {
    await updateModel(db, id, {
      name: rest.name,
      lab: rest.lab,
      family: rest.family,
      status: rest.status,
      license: rest.license,
      apiModelId: rest.apiModelId ?? null,
      releaseDate: rest.releaseDate ?? null,
      knowledgeCutoff: rest.knowledgeCutoff ?? null,
      contextWindow: rest.contextWindow ?? null,
      maxOutput: rest.maxOutput ?? null,
      summary: rest.summary ?? null,
      announcementUrl: rest.announcementUrl ?? null,
      docsUrl: rest.docsUrl ?? null,
      deprecationDate: rest.deprecationDate ?? null,
      retirementDate: rest.retirementDate ?? null,
      migrationTargetSlug: rest.migrationTargetSlug ?? null,
      lifecycleSourceUrl: rest.lifecycleSourceUrl ?? null,
    })
  } catch (err: unknown) {
    return {
      error: `Failed to update model: ${err instanceof Error ? err.message : String(err)}`,
    }
  }

  revalidatePath("/models")
  revalidatePath(`/models/${slug}`)
  revalidatePath("/admin/models")
  revalidatePath(`/admin/models/${slug}`)

  return { success: true }
}

// ─── addPricingAction ─────────────────────────────────────────────────────────

export type PricingFormState = { error?: string; success?: boolean }

const PricingFormSchema = z.object({
  modelId: z.string().uuid(),
  inputPerMtok: z.coerce.number().min(0),
  outputPerMtok: z.coerce.number().min(0),
  cachedInputPerMtok: optionalDecimal(0, 999_999),
  effectiveDate: z.string().date(),
  sourceUrl: z.string().url(),
})

export async function addPricingAction(
  _prev: PricingFormState,
  formData: FormData,
): Promise<PricingFormState> {
  const parsed = PricingFormSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: parsed.error.message }
  }

  const { modelId, inputPerMtok, outputPerMtok, cachedInputPerMtok, effectiveDate, sourceUrl } =
    parsed.data
  const db = getDb() as unknown as AnyPgDb

  await addPricingSnapshot(db, {
    modelId,
    inputPerMtok: String(inputPerMtok),
    outputPerMtok: String(outputPerMtok),
    cachedInputPerMtok: cachedInputPerMtok != null ? String(cachedInputPerMtok) : null,
    effectiveDate,
    sourceUrl,
  })

  revalidatePath("/leaderboard")

  return { success: true }
}

// ─── addBenchmarkAction ───────────────────────────────────────────────────────

export type BenchmarkFormState = { error?: string; success?: boolean }

const BenchmarkFormSchema = z.object({
  modelId: z.string().uuid(),
  benchmark: z.string().min(1).max(100),
  score: z.coerce.number(),
  maxScore: emptyToUndefined.pipe(z.coerce.number().positive().optional()),
  selfReported: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
  sourceUrl: z.string().url(),
})

export async function addBenchmarkAction(
  _prev: BenchmarkFormState,
  formData: FormData,
): Promise<BenchmarkFormState> {
  const parsed = BenchmarkFormSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: parsed.error.message }
  }

  const { modelId, benchmark, score, maxScore, selfReported, sourceUrl } = parsed.data
  const db = getDb() as unknown as AnyPgDb

  await addBenchmarkScore(db, {
    modelId,
    benchmark,
    score: String(score),
    ...(maxScore != null && { maxScore: String(maxScore) }),
    selfReported,
    sourceUrl,
  })

  return { success: true }
}

// ─── approveSummaryDraftAction ────────────────────────────────────────────────

export type ApproveSummaryDraftState = { error?: string; success?: boolean }

export async function approveSummaryDraftAction(
  _prev: ApproveSummaryDraftState,
  formData: FormData,
): Promise<ApproveSummaryDraftState> {
  const id = formData.get("id")
  if (!id || typeof id !== "string") return { error: "Missing model ID" }

  const db = getDb() as unknown as AnyPgDb
  try {
    await approveSummaryDraft(db, id)
  } catch (err: unknown) {
    return { error: `Failed to approve: ${err instanceof Error ? err.message : String(err)}` }
  }

  revalidatePath("/admin/models/drafts")
  return { success: true }
}
