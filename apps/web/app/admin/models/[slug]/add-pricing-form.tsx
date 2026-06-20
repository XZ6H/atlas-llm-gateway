"use client"

import { addPricingAction } from "@/lib/actions/models"
import { useActionState } from "react"

const inputClass =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-rule-strong)] transition-colors"

export function AddPricingForm({ modelId }: { modelId: string }) {
  const [state, formAction, pending] = useActionState(addPricingAction, {})

  return (
    <form action={formAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <input type="hidden" name="modelId" value={modelId} />
      <label className="flex flex-col gap-1.5">
        <span className="section-label">Input $/Mtok *</span>
        <input name="inputPerMtok" type="number" step="0.0001" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="section-label">Output $/Mtok *</span>
        <input name="outputPerMtok" type="number" step="0.0001" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="section-label">Cached input $/Mtok</span>
        <input name="cachedInputPerMtok" type="number" step="0.0001" className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="section-label">Effective date *</span>
        <input name="effectiveDate" type="date" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="section-label">Source URL * (no unsourced prices)</span>
        <input name="sourceUrl" type="url" required className={inputClass} />
      </label>

      {state.error && (
        <p className="text-sm text-[var(--color-accent)] sm:col-span-2">{state.error}</p>
      )}
      {state.success && (
        <p className="text-sm text-[var(--color-active)] sm:col-span-2">Snapshot added.</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="justify-self-start rounded-[var(--radius-md)] border border-[var(--color-rule-strong)] px-4 py-2 text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-paper-raised)] disabled:opacity-50"
      >
        {pending ? "Adding…" : "Add snapshot"}
      </button>
    </form>
  )
}
