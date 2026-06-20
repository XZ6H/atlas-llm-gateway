import { listModels } from "@/lib/db/models"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import type { MetadataRoute } from "next"

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/models`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/leaderboard`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/compare`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/news`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${BASE_URL}/search`, changeFrequency: "monthly", priority: 0.5 },
  ]

  // Fetch all model slugs for dynamic routes
  let modelRoutes: MetadataRoute.Sitemap = []
  const compareRoutes: MetadataRoute.Sitemap = []
  try {
    const db = getDb() as unknown as AnyPgDb
    const { models } = await listModels(db, { limit: 1000 })
    modelRoutes = models.map((m) => ({
      url: `${BASE_URL}/models/${m.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      lastModified: m.updatedAt,
    }))

    // Pairwise compare pages — the highest-intent query surface
    const active = models.filter((m) => m.status === "active")
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        compareRoutes.push({
          url: `${BASE_URL}/compare?a=${active[i]?.slug}&b=${active[j]?.slug}`,
          changeFrequency: "weekly" as const,
          priority: 0.7,
        })
      }
    }
  } catch {
    // DB unavailable at build time — static routes only
  }

  return [...staticRoutes, ...modelRoutes, ...compareRoutes]
}
