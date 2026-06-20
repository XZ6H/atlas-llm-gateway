import { z } from "zod"
// extendZodWithOpenApi is called once in lib/api/registry.ts — not here

export const ModelStatusSchema = z
  .enum(["active", "deprecated", "retired"])
  .openapi({ description: "Lifecycle status of the model" })

export const LicenseSchema = z.enum(["proprietary", "open_weights"])

export const ModalitySchema = z.enum(["text", "image", "audio", "video"])

export const SummaryStatusSchema = z.enum(["ai_draft", "approved"])

export const ModelSchema = z
  .object({
    id: z.string().uuid(),
    slug: z
      .string()
      .min(1)
      .max(100)
      .regex(/^[a-z0-9.-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
    name: z.string().min(1).max(150),
    apiModelId: z.string().min(1).max(150).nullable(),
    lab: z.string().min(1).max(100),
    family: z.string().min(1).max(100),
    status: ModelStatusSchema,
    releaseDate: z.string().date().nullable(),
    knowledgeCutoff: z.string().min(1).max(50).nullable(),
    contextWindow: z.number().int().positive().nullable(),
    maxOutput: z.number().int().positive().nullable(),
    modalitiesIn: z.array(ModalitySchema),
    modalitiesOut: z.array(ModalitySchema),
    license: LicenseSchema,
    summary: z.string().min(1).max(5000).nullable(),
    summaryStatus: SummaryStatusSchema.nullable(),
    announcementUrl: z.string().url().nullable(),
    docsUrl: z.string().url().nullable(),
    deprecationDate: z.string().date().nullable(),
    retirementDate: z.string().date().nullable(),
    migrationTargetSlug: z.string().max(100).nullable(),
    lastVerifiedAt: z.date().nullable(),
    createdAt: z.date(),
    updatedAt: z.date(),
    deletedAt: z.date().nullable(),
  })
  .openapi("Model")

export const PricingSnapshotSchema = z
  .object({
    id: z.string().uuid(),
    modelId: z.string().uuid(),
    inputPerMtok: z.number().min(0),
    outputPerMtok: z.number().min(0),
    cachedInputPerMtok: z.number().min(0).nullable(),
    effectiveDate: z.string().date(),
    sourceUrl: z.string().url(),
  })
  .openapi("PricingSnapshot")

export const BenchmarkScoreSchema = z
  .object({
    id: z.string().uuid(),
    modelId: z.string().uuid(),
    benchmark: z.string().min(1).max(100),
    score: z.number(),
    maxScore: z.number().positive(),
    selfReported: z.boolean(),
    sourceUrl: z.string().url(),
  })
  .openapi("BenchmarkScore")

export const ModelFactSchema = z
  .object({
    id: z.string().uuid(),
    modelId: z.string().uuid(),
    fact: z.string().min(1).max(2000),
    category: z.enum(["changelog", "capability", "trivia"]),
    sourceUrl: z.string().url(),
    verified: z.boolean(),
    createdAt: z.date(),
  })
  .openapi("ModelFact")

// API request/response shapes
export const ModelListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(20),
  status: ModelStatusSchema.optional(),
  lab: z.string().min(1).max(100).optional(),
  license: LicenseSchema.optional(),
  sortBy: z.enum(["name", "releaseDate", "contextWindow", "createdAt"]).default("releaseDate"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
})

export const ModelListResponseSchema = z.object({
  data: z.array(ModelSchema),
  meta: z.object({
    nextCursor: z.string().nullable(),
    total: z.number().int(),
  }),
})

export const ModelDetailResponseSchema = z.object({
  data: ModelSchema,
})

// Inferred TypeScript types
export type Model = z.infer<typeof ModelSchema>
export type PricingSnapshot = z.infer<typeof PricingSnapshotSchema>
export type BenchmarkScore = z.infer<typeof BenchmarkScoreSchema>
export type ModelFact = z.infer<typeof ModelFactSchema>
export type ModelStatus = z.infer<typeof ModelStatusSchema>
export type ModelListQuery = z.infer<typeof ModelListQuerySchema>
