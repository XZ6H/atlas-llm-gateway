import * as schema from "./schema"

// Use Neon serverless HTTP driver in production (DATABASE_URL points to Neon).
// Fall back to node-postgres for local dev (plain postgres:// URLs).
function isNeonUrl(url: string) {
  return url.includes(".neon.tech") || url.includes(".aws.neon.tech")
}

function createDbFromUrl(url: string) {
  if (isNeonUrl(url)) {
    const { neon } = require("@neondatabase/serverless")
    const { drizzle } = require("drizzle-orm/neon-http")
    return drizzle(neon(url), { schema })
  }
  // Local dev: use node-postgres
  const { Pool } = require("pg")
  const { drizzle } = require("drizzle-orm/node-postgres")
  const pool = new Pool({ connectionString: url })
  return drizzle(pool, { schema })
}

export function createDb(databaseUrl: string) {
  return createDbFromUrl(databaseUrl)
}

let _db: ReturnType<typeof createDb> | null = null

export function getDb() {
  if (!_db) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error("DATABASE_URL is not set")
    _db = createDb(url)
  }
  return _db
}

export type Db = ReturnType<typeof createDb>
export * from "./schema"

import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"
export type AnyPgDb = PgDatabase<PgQueryResultHKT, Record<string, unknown>>
