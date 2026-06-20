/**
 * OpenAPI spec for GET /api/leaderboard
 */
import { registry } from "@/lib/api/registry"
import { z } from "zod"

const LeaderboardEntrySchema = z
  .object({
    id: z.string().uuid(),
    slug: z.string(),
    name: z.string(),
    lab: z.string(),
    status: z.enum(["active", "deprecated", "retired"]),
    contextWindow: z.number().int().nullable(),
    rank: z.number().int(),
    inputPerMtok: z.number(),
    outputPerMtok: z.number(),
    pricingSourceUrl: z.string().url(),
    pricingEffectiveDate: z.string(),
  })
  .openapi("LeaderboardEntry")

registry.registerPath({
  method: "get",
  path: "/api/leaderboard",
  operationId: "getLeaderboard",
  summary: "Models ranked by price or context window, latest pricing joined",
  tags: ["Leaderboard"],
  request: {
    query: z.object({
      sort: z.enum(["inputPrice", "outputPrice", "contextWindow"]).default("inputPrice"),
      limit: z.number().int().min(1).max(100).default(100),
    }),
  },
  responses: {
    200: {
      description: "Ranked list of models with latest pricing",
      content: {
        "application/json": {
          schema: z.object({ data: z.array(LeaderboardEntrySchema) }),
        },
      },
    },
    400: { description: "Invalid query parameters" },
    429: { description: "Rate limit exceeded" },
  },
})
