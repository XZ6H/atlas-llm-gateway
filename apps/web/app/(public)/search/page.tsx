import { SearchBox } from "@/components/search/search-box"
import type { Metadata } from "next"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "Search",
  description: "Search AI models, labs, and news.",
}

type PageProps = {
  searchParams: Promise<{ q?: string }>
}

export default async function SearchPage({ searchParams }: PageProps) {
  const { q } = await searchParams

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-display text-4xl text-[var(--color-ink)] sm:text-5xl">Search</h1>
      <Suspense>
        <SearchBox initialQuery={q ?? ""} />
      </Suspense>
    </div>
  )
}
