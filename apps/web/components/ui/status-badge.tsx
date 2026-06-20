import { cn } from "@/lib/utils/cn"

export type ModelStatus = "active" | "deprecated" | "retired"

const STATUS_STYLES: Record<ModelStatus, { dot: string; text: string }> = {
  active: { dot: "bg-[var(--color-active)]", text: "text-[var(--color-active)]" },
  deprecated: { dot: "bg-[var(--color-deprecated)]", text: "text-[var(--color-deprecated)]" },
  retired: { dot: "bg-[var(--color-retired)]", text: "text-[var(--color-retired)]" },
}

export function StatusBadge({ status, className }: { status: ModelStatus; className?: string }) {
  const styles = STATUS_STYLES[status]
  return (
    <span
      data-testid="status-badge"
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.1em]",
        styles.text,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", styles.dot)} />
      {status}
    </span>
  )
}
