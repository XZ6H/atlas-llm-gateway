import { getLeaderboard } from "@/lib/db/leaderboard"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { NextResponse } from "next/server"
import { z } from "zod"

const QuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(100),
  sort: z.enum(["inputPrice", "outputPrice", "contextWindow"]).default("inputPrice"),
})

export async function GET(req: Request) {
  const url = new URL(req.url)
  const parsed = QuerySchema.safeParse(Object.fromEntries(url.searchParams))
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 })
  }

  const db = getDb() as unknown as AnyPgDb
  const entries = await getLeaderboard(db, { limit: parsed.data.limit, sort: parsed.data.sort })

  return NextResponse.json({ data: entries })
}
