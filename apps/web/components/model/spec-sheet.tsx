import { CiteLink } from "@/components/ui/cite-link"
import { formatContext, formatDate } from "@/lib/utils/format"

type SpecSheetProps = {
  apiModelId: string | null
  releaseDate: string | null
  knowledgeCutoff: string | null
  contextWindow: number | null
  maxOutput: number | null
  modalitiesIn: string[]
  modalitiesOut: string[]
  license: "proprietary" | "open_weights"
  docsUrl: string | null
  announcementUrl: string | null
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[var(--color-rule)] py-2.5 last:border-b-0">
      <dt className="text-xs text-[var(--color-ink-muted)]">{label}</dt>
      <dd className="text-right font-mono text-xs text-[var(--color-ink)]">{children}</dd>
    </div>
  )
}

export function SpecSheet({
  apiModelId,
  releaseDate,
  knowledgeCutoff,
  contextWindow,
  maxOutput,
  modalitiesIn,
  modalitiesOut,
  license,
  docsUrl,
  announcementUrl,
}: SpecSheetProps) {
  return (
    <section data-testid="spec-sheet" className="section-rule">
      <h2 className="section-label mb-2">
        Spec sheet
        <CiteLink href={docsUrl} label="docs" />
      </h2>
      <dl>
        <Row label="API model id">
          {apiModelId ? (
            <span className="rounded-[var(--radius-sm)] bg-[var(--color-paper-sunken)] px-1.5 py-0.5">
              {apiModelId}
            </span>
          ) : (
            "—"
          )}
        </Row>
        <Row label="Released">
          {formatDate(releaseDate)}
          {releaseDate && <CiteLink href={announcementUrl} />}
        </Row>
        <Row label="Knowledge cutoff">{knowledgeCutoff ?? "—"}</Row>
        <Row label="Context window">{formatContext(contextWindow)}</Row>
        <Row label="Max output">{formatContext(maxOutput)}</Row>
        <Row label="Modalities">{`${modalitiesIn.join(", ")} → ${modalitiesOut.join(", ")}`}</Row>
        <Row label="License">{license === "open_weights" ? "open weights" : "proprietary"}</Row>
      </dl>
    </section>
  )
}
