import { StatusBadge } from "@/components/ui/status-badge"
import { cn } from "@/lib/utils/cn"
import { formatContext, formatPrice } from "@/lib/utils/format"
import Link from "next/link"

type ModelCardProps = {
  slug: string
  name: string
  lab: string
  status: "active" | "deprecated" | "retired"
  contextWindow?: number | null
  inputPerMtok?: number | string | null
  outputPerMtok?: number | string | null
  releaseDate?: string | null
  className?: string
}

export function ModelCard({
  slug,
  name,
  lab,
  status,
  contextWindow,
  inputPerMtok,
  outputPerMtok,
  className,
}: ModelCardProps) {
  const hasPricing = inputPerMtok != null && outputPerMtok != null

  return (
    <Link
      href={`/models/${slug}`}
      className={cn(
        "group flex flex-col gap-3 border border-[var(--color-rule)] bg-[var(--color-paper-raised)] p-5 rounded-[var(--radius-md)] transition-colors hover:border-[var(--color-rule-strong)]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="section-label">{lab}</span>
        <StatusBadge status={status} />
      </div>

      <p className="font-display text-xl leading-snug text-[var(--color-ink)] group-hover:text-[var(--color-accent)] transition-colors">
        {name}
      </p>

      <div className="mt-auto flex items-baseline justify-between border-t border-[var(--color-rule)] pt-3">
        {contextWindow != null ? (
          <span className="font-mono text-xs text-[var(--color-ink-muted)]">
            {formatContext(contextWindow)} ctx
          </span>
        ) : (
          <span />
        )}
        {hasPricing && (
          <span className="font-mono text-xs text-[var(--color-ink)]">
            {formatPrice(inputPerMtok)} / {formatPrice(outputPerMtok)}{" "}
            <span className="text-[var(--color-ink-faint)]">Mtok</span>
          </span>
        )}
      </div>
    </Link>
  )
}
