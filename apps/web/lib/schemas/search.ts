import { z } from "zod"
// extendZodWithOpenApi is called once in lib/api/registry.ts — not here

export const SearchQuerySchema = z.object({
  q: z.string().min(1).max(200),
  type: z.enum(["all", "models", "news"]).default("all"),
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).default(0),
})

export const SearchResultSchema = z.object({
  data: z.object({
    models: z.array(
      z.object({
        id: z.string().uuid(),
        slug: z.string(),
        name: z.string(),
        lab: z.string(),
        status: z.enum(["active", "deprecated", "retired"]),
        highlight: z.string().nullable(),
      }),
    ),
    news: z.array(
      z.object({
        id: z.string().uuid(),
        title: z.string(),
        source: z.string(),
        publishedAt: z.date(),
        highlight: z.string().nullable(),
      }),
    ),
    total: z.number().int(),
  }),
})

export type SearchQuery = z.infer<typeof SearchQuerySchema>
