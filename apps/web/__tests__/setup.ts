import "@testing-library/jest-dom"
// Call extendZodWithOpenApi(z) once so .openapi() is available on all Zod types in tests
import "@/lib/api/registry"
import { cleanup } from "@testing-library/react"
import { afterAll, afterEach, beforeAll } from "vitest"
import { server } from "./helpers/handlers"

// MSW + RTL cleanup runs only in jsdom (component) tests.
// Node-environment tests (DB integration with testcontainers) skip this block
// so MSW doesn't intercept Docker API calls made by testcontainers.
if (typeof window !== "undefined") {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
  afterEach(() => {
    server.resetHandlers()
    cleanup()
  })
  afterAll(() => server.close())
}
