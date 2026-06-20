import { listModels } from "@/lib/db/models"
import { getDb, modelsTable } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { and, count, eq, isNull } from "drizzle-orm"
import { NextResponse } from "next/server"
import { z } from "zod"

const QuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["active", "deprecated", "retired"]).optional(),
  lab: z.string().min(1).max(100).optional(),
  license: z.enum(["proprietary", "open_weights"]).optional(),
})

export async function GET(req: Request) {
  const url = new URL(req.url)
  const params = Object.fromEntries(url.searchParams)

  const parsed = QuerySchema.safeParse(params)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 })
  }

  const { cursor, limit, status, lab, license } = parsed.data
  const db = getDb() as unknown as AnyPgDb

  const countConditions = [isNull(modelsTable.deletedAt)]
  if (status) countConditions.push(eq(modelsTable.status, status))
  if (lab) countConditions.push(eq(modelsTable.lab, lab))
  if (license) countConditions.push(eq(modelsTable.license, license))

  const [result, totalRows] = await Promise.all([
    listModels(db, {
      limit,
      cursor: cursor ?? null,
      ...(status !== undefined && { status }),
      ...(lab !== undefined && { lab }),
      ...(license !== undefined && { license }),
    }),
    db
      .select({ count: count() })
      .from(modelsTable)
      .where(and(...countConditions)),
  ])

  return NextResponse.json({
    data: result.models,
    meta: {
      nextCursor: result.nextCursor,
      total: totalRows[0]?.count ?? 0,
    },
  })
}
