import { listAiDraftModels } from "@/lib/db/models"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import type { Metadata } from "next"
import Link from "next/link"
import { ApproveButton } from "./approve-button"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Summary Draft Review Queue — Admin" }

export default async function SummaryDraftQueuePage() {
  const db = getDb() as unknown as AnyPgDb
  const drafts = await listAiDraftModels(db)

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="mb-1 font-display text-2xl text-[var(--color-ink)]">
          Summary Draft Review Queue
        </h1>
        <p className="text-sm text-[var(--color-ink-muted)]">
          AI-drafted model summaries waiting for human review before publishing.
        </p>
      </div>

      {drafts.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-6 py-12 text-center">
          <p className="text-sm text-[var(--color-ink-muted)]">No drafts pending review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {drafts.map((model) => (
            <div
              key={model.id}
              className="rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] p-5"
            >
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <div className="mb-0.5 flex items-center gap-2">
                    <h2 className="font-display text-lg text-[var(--color-ink)]">{model.name}</h2>
                    <span className="font-mono text-xs text-[var(--color-ink-muted)]">
                      {model.slug}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[var(--color-ink-muted)]">
                    <Link
                      href={`/models/${model.slug}`}
                      target="_blank"
                      className="text-[var(--color-accent)] hover:underline"
                    >
                      View profile ↗
                    </Link>
                    <Link
                      href={`/admin/models/${model.slug}`}
                      className="text-[var(--color-accent)] hover:underline"
                    >
                      Edit ↗
                    </Link>
                  </div>
                </div>
                <ApproveButton modelId={model.id} slug={model.slug} />
              </div>

              {model.summary ? (
                <div className="rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-3">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-ink)]">
                    {model.summary}
                  </p>
                </div>
              ) : (
                <p className="text-sm italic text-[var(--color-ink-muted)]">No summary text yet.</p>
              )}

              <div className="mt-3 flex items-center gap-4 text-xs text-[var(--color-ink-muted)]">
                {model.announcementUrl && (
                  <a
                    href={model.announcementUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    Source ↗
                  </a>
                )}
                <span>Added {new Date(model.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
