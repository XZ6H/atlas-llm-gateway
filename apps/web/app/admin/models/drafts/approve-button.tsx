"use client"

import { type ApproveSummaryDraftState, approveSummaryDraftAction } from "@/lib/actions/models"
import { useActionState } from "react"

const initial: ApproveSummaryDraftState = {}

export function ApproveButton({ modelId }: { modelId: string; slug: string }) {
  const [state, action, pending] = useActionState(
    async (prev: ApproveSummaryDraftState, formData: FormData) =>
      approveSummaryDraftAction(prev, formData),
    initial,
  )

  if (state.success) {
    return <span className="text-xs font-medium text-[var(--color-active)]">Approved ✓</span>
  }

  return (
    <form action={action}>
      <input type="hidden" name="id" value={modelId} />
      {state.error && <p className="mb-1 text-xs text-[var(--color-accent)]">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-[var(--radius-md)] bg-[var(--color-active)] px-4 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Approving…" : "Approve Summary"}
      </button>
    </form>
  )
}
