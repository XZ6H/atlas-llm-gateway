"use client"

import { addBenchmarkAction } from "@/lib/actions/models"
import { useActionState } from "react"

const inputClass =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-rule-strong)] transition-colors"

export function AddBenchmarkForm({ modelId }: { modelId: string }) {
  const [state, formAction, pending] = useActionState(addBenchmarkAction, {})

  return (
    <form action={formAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <input type="hidden" name="modelId" value={modelId} />
      <label className="flex flex-col gap-1.5">
        <span className="section-label">Benchmark *</span>
        <input
          name="benchmark"
          required
          maxLength={100}
          placeholder="SWE-bench Verified"
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="section-label">Score *</span>
        <input name="score" type="number" step="0.01" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="section-label">Max score (default 100)</span>
        <input name="maxScore" type="number" step="0.01" className={inputClass} />
      </label>
      <label className="flex items-center gap-2 self-end pb-2">
        <input name="selfReported" type="checkbox" defaultChecked className="h-4 w-4" />
        <span className="text-sm text-[var(--color-ink-muted)]">Self-reported by the lab</span>
      </label>
      <label className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="section-label">Source URL * (published numbers only)</span>
        <input name="sourceUrl" type="url" required className={inputClass} />
      </label>

      {state.error && (
        <p className="text-sm text-[var(--color-accent)] sm:col-span-2">{state.error}</p>
      )}
      {state.success && (
        <p className="text-sm text-[var(--color-active)] sm:col-span-2">Score added.</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="justify-self-start rounded-[var(--radius-md)] border border-[var(--color-rule-strong)] px-4 py-2 text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-paper-raised)] disabled:opacity-50"
      >
        {pending ? "Adding…" : "Add score"}
      </button>
    </form>
  )
}
