/**
 * Type-safe API client generated from the OpenAPI spec.
 * Uses openapi-fetch — all paths/methods/params/responses are typed
 * from the generated types in types.generated.ts.
 *
 * Usage:
 *   import { apiClient } from "@/lib/api/client"
 *   const { data, error } = await apiClient.GET("/api/models/{slug}", {
 *     params: { path: { slug: "sophie-rain" } }
 *   })
 *   // data is fully typed — no casting needed
 */
import createClient from "openapi-fetch"
import type { paths } from "./types.generated"

export const apiClient = createClient<paths>({
  baseUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
})
