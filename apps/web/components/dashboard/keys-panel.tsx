"use client"

import { type ActionState, createAtlasKeyAction, revokeAtlasKeyAction } from "@/lib/actions/gateway"
import { useActionState } from "react"

export type PublicKey = {
  id: string
  prefix: string
  last4: string
  label: string | null
  budgetUsdMonthly: string | null
  revokedAt: Date | null
  lastUsedAt: Date | null
}

const inputClass =
  "rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-rule-strong)]"

export function KeysPanel({
  keys,
  budgetsEnabled,
}: { keys: PublicKey[]; budgetsEnabled: boolean }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    createAtlasKeyAction,
    {},
  )
  const active = keys.filter((k) => !k.revokedAt)

  return (
    <div className="flex flex-col gap-8">
      {/* Newly created key — shown once */}
      {state.rawKey && (
        <div className="border-l-2 border-[var(--color-accent)] bg-[var(--color-accent-soft)] px-4 py-3">
          <p className="text-sm font-semibold text-[var(--color-ink)]">
            Copy your key now — it won't be shown again.
          </p>
          <code className="mt-2 block overflow-x-auto rounded-[var(--radius-sm)] bg-[var(--color-paper-raised)] px-3 py-2 font-mono text-sm text-[var(--color-ink)]">
            {state.rawKey}
          </code>
        </div>
      )}

      {/* Create form */}
      <form
        action={formAction}
        className="flex flex-wrap items-end gap-3"
        data-testid="create-key-form"
      >
        <label className="flex flex-col gap-1.5">
          <span className="section-label">Label</span>
          <input name="label" placeholder="production" className={inputClass} />
        </label>
        {budgetsEnabled && (
          <label className="flex flex-col gap-1.5">
            <span className="section-label">Monthly budget (USD)</span>
            <input
              name="budgetUsdMonthly"
              type="number"
              step="0.01"
              placeholder="optional"
              className={inputClass}
            />
          </label>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-[var(--radius-md)] bg-[var(--color-ink)] px-5 py-2 text-sm font-semibold text-[var(--color-paper)] hover:opacity-85 disabled:opacity-50"
        >
          {pending ? "…" : "Create key"}
        </button>
        {state.error && <p className="w-full text-sm text-[var(--color-accent)]">{state.error}</p>}
      </form>

      {/* Existing keys */}
      {active.length === 0 ? (
        <p className="text-sm text-[var(--color-ink-muted)]">No active keys yet.</p>
      ) : (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[var(--color-rule-strong)]">
              <th className="section-label py-2 font-normal">Key</th>
              <th className="section-label py-2 font-normal">Label</th>
              <th className="section-label py-2 font-normal">Budget</th>
              <th className="section-label py-2 font-normal">Last used</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {active.map((k) => (
              <tr key={k.id} className="border-b border-[var(--color-rule)] last:border-b-0">
                <td className="py-2.5 font-mono text-sm text-[var(--color-ink)]">
                  {k.prefix}…{k.last4}
                </td>
                <td className="py-2.5 text-sm text-[var(--color-ink-muted)]">{k.label ?? "—"}</td>
                <td className="py-2.5 font-mono text-sm text-[var(--color-ink-muted)]">
                  {k.budgetUsdMonthly ? `$${Number(k.budgetUsdMonthly).toFixed(2)}/mo` : "—"}
                </td>
                <td className="py-2.5 font-mono text-xs text-[var(--color-ink-faint)]">
                  {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleDateString() : "never"}
                </td>
                <td className="py-2.5 text-right">
                  <form action={revokeAtlasKeyAction}>
                    <input type="hidden" name="id" value={k.id} />
                    <button
                      type="submit"
                      className="text-xs text-[var(--color-accent)] hover:underline"
                    >
                      Revoke
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
