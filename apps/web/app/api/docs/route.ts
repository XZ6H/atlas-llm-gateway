/**
 * API documentation — available at /api/docs in development only.
 * Powered by Scalar, a modern alternative to Swagger UI.
 */
import { ApiReference } from "@scalar/nextjs-api-reference"

if (process.env.NODE_ENV === "production") {
  // Docs are dev-only — don't expose in prod
}

export const GET = ApiReference({
  spec: { url: "/api/openapi.json" },
  theme: "saturn",
  layout: "modern",
  darkMode: true,
})
