import { getBenchmarksForModel } from "@/lib/db/benchmarks"
import { getFactsForModel } from "@/lib/db/facts"
import { getModelBySlug } from "@/lib/db/models"
import { getNewsForModel } from "@/lib/db/news"
import { getPricingForModel } from "@/lib/db/pricing"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { NextResponse } from "next/server"

type RouteContext = { params: Promise<{ slug: string }> }

export async function GET(_req: Request, { params }: RouteContext) {
  const { slug } = await params
  const db = getDb() as unknown as AnyPgDb

  const model = await getModelBySlug(db, slug)
  if (!model) {
    return NextResponse.json({ error: "Model not found" }, { status: 404 })
  }

  const [pricing, benchmarks, facts, recentNews] = await Promise.all([
    getPricingForModel(db, model.id),
    getBenchmarksForModel(db, model.id),
    getFactsForModel(db, model.id),
    getNewsForModel(db, model.id, { limit: 5 }),
  ])

  return NextResponse.json({
    data: {
      ...model,
      pricing,
      benchmarks,
      facts,
      recentNews,
    },
  })
}
