import * as fs from "node:fs"
import * as path from "node:path"
/**
 * Deep-validates specs/openapi.yaml using swagger-parser (resolves $refs,
 * checks for circular references, validates against OpenAPI 3.1 schema).
 * Also checks that every route.ts has a matching route.spec.ts.
 *
 * Run via: pnpm spec:validate
 */
import SwaggerParser from "@apidevtools/swagger-parser"

const specPath = path.resolve(__dirname, "../../../specs/openapi.yaml")
const apiDir = path.resolve(__dirname, "../app/api")

// 1. Validate spec exists
if (!fs.existsSync(specPath)) {
  console.error("✗ specs/openapi.yaml not found. Run: pnpm spec:generate")
  process.exit(1)
}

function walk(dir: string): string[] {
  const results: string[] = []
  if (!fs.existsSync(dir)) return results
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) results.push(...walk(full))
    else if (entry.name === "route.ts") results.push(full)
  }
  return results
}
;(async () => {
  // 2. Deep structural validation via swagger-parser
  try {
    const api = await SwaggerParser.validate(specPath)
    const pathCount = Object.keys((api as { paths?: object }).paths ?? {}).length
    console.log(`✓ OpenAPI spec is valid (${pathCount} paths)`)
  } catch (err) {
    console.error("✗ OpenAPI spec is invalid:")
    console.error(err instanceof Error ? err.message : err)
    process.exit(1)
  }

  // 3. Check every route.ts has a sibling route.spec.ts
  const routeFiles = walk(apiDir)
  let missingSpecs = 0

  for (const routeFile of routeFiles) {
    const specFile = routeFile.replace("route.ts", "route.spec.ts")
    if (!fs.existsSync(specFile)) {
      const rel = path.relative(path.resolve(__dirname, ".."), routeFile)
      console.error(`✗ Missing route.spec.ts for ${rel}`)
      missingSpecs++
    }
  }

  if (missingSpecs > 0) {
    console.error(`\n${missingSpecs} route(s) are missing a route.spec.ts`)
    console.error("Every route.ts must have a co-located route.spec.ts")
    process.exit(1)
  }

  console.log(`✓ All ${routeFiles.length} route(s) have co-located specs`)
  console.log("✓ Spec validation complete")
})()
