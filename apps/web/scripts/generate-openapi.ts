import * as fs from "node:fs"
import { createRequire } from "node:module"
import * as path from "node:path"
/**
 * Auto-discovers all route.spec.ts files under app/api/ and generates
 * specs/openapi.yaml from them. Never manually maintained — add a
 * route.spec.ts next to your route.ts and it's automatically included.
 *
 * Run via: pnpm spec:generate
 */
import { OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi"
import * as yaml from "yaml"

// Must import registry before any route.spec.ts files so extendZodWithOpenApi
// is called first (it's called in registry.ts)
import { registry } from "../lib/api/registry"

const require = createRequire(import.meta.url)
const apiDir = path.resolve(__dirname, "../app/api")

function findRouteSpecs(dir: string): string[] {
  const results: string[] = []
  if (!fs.existsSync(dir)) return results
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) results.push(...findRouteSpecs(full))
    else if (entry.name === "route.spec.ts") results.push(full)
  }
  return results
}

const specFiles = findRouteSpecs(apiDir)
console.log(`Found ${specFiles.length} route spec files:`)
for (const f of specFiles) {
  const rel = path.relative(path.resolve(__dirname, ".."), f)
  console.log(`  ${rel}`)
  // Importing the file causes its registry.registerPath() calls to execute
  require(f.replace(".ts", ""))
}

const generator = new OpenApiGeneratorV31(registry.definitions)
const document = generator.generateDocument({
  openapi: "3.1.0",
  info: {
    title: "OF Fandom API",
    version: "0.1.0",
    description:
      "Public API for the OF Fandom wiki. All responses: { data, meta?, error? }. Pagination is cursor-based.",
    contact: { email: "hhsriteja@gmail.com" },
  },
  servers: [
    { url: "http://localhost:3000", description: "Local dev" },
    { url: "https://offandom.com", description: "Production" },
  ],
})

const outputPath = path.resolve(__dirname, "../../../specs/openapi.yaml")
fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, yaml.stringify(document))
console.log("\n✓ OpenAPI spec written to specs/openapi.yaml")
console.log(`  Paths: ${Object.keys(document.paths ?? {}).length}`)
