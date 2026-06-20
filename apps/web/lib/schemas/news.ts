import { z } from "zod"
// extendZodWithOpenApi is called once in lib/api/registry.ts — not here

export const NewsArticleSchema = z
  .object({
    id: z.string().uuid(),
    modelId: z.string().uuid().nullable(),
    title: z.string().min(1).max(500),
    summary: z.string().min(1).max(1000).nullable(),
    url: z.string().url(),
    source: z.string().min(1).max(200),
    sentiment: z.enum(["positive", "neutral", "negative"]).nullable(),
    publishedAt: z.date(),
    createdAt: z.date(),
  })
  .openapi("NewsArticle")

export const NewsListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(20),
  modelId: z.string().uuid().optional(),
  sentiment: z.enum(["positive", "neutral", "negative"]).optional(),
})

export const NewsListResponseSchema = z.object({
  data: z.array(NewsArticleSchema),
  meta: z.object({
    nextCursor: z.string().nullable(),
    total: z.number().int(),
  }),
})

export type NewsArticle = z.infer<typeof NewsArticleSchema>
export type NewsListQuery = z.infer<typeof NewsListQuerySchema>
