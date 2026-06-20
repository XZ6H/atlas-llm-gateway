"use client"

import {
  type ActionState,
  addProviderKeyAction,
  deleteProviderKeyAction,
} from "@/lib/actions/gateway"
import { useActionState } from "react"

export type PublicCredential = {
  id: string
  provider: string
  label: string | null
  last4: string
}

const PROVIDERS = ["openai", "anthropic", "google", "groq", "openrouter", "xai", "deepseek"]

const inputClass =
  "rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-rule-strong)]"

export function ProvidersPanel({ credentials }: { credentials: PublicCredential[] }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    addProviderKeyAction,
    {},
  )

  return (
    <div className="flex flex-col gap-8">
      <form
        action={formAction}
        className="flex flex-wrap items-end gap-3"
        data-testid="add-provider-form"
      >
        <label className="flex flex-col gap-1.5">
          <span className="section-label">Provider</span>
          <select name="provider" className={inputClass} defaultValue="openai">
            {PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="section-label">API key</span>
          <input
            name="apiKey"
            type="password"
            required
            placeholder="sk-…"
            className={`${inputClass} w-64`}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="section-label">Label</span>
          <input name="label" placeholder="optional" className={inputClass} />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded-[var(--radius-md)] bg-[var(--color-ink)] px-5 py-2 text-sm font-semibold text-[var(--color-paper)] hover:opacity-85 disabled:opacity-50"
        >
          {pending ? "…" : "Add key"}
        </button>
        {state.error && <p className="w-full text-sm text-[var(--color-accent)]">{state.error}</p>}
        {state.success && (
          <p className="w-full text-sm text-[var(--color-active)]">
            Provider key stored (encrypted).
          </p>
        )}
      </form>

      {credentials.length === 0 ? (
        <p className="text-sm text-[var(--color-ink-muted)]">
          No provider keys yet. Add at least one to start routing.
        </p>
      ) : (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[var(--color-rule-strong)]">
              <th className="section-label py-2 font-normal">Provider</th>
              <th className="section-label py-2 font-normal">Label</th>
              <th className="section-label py-2 font-normal">Key</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {credentials.map((c) => (
              <tr key={c.id} className="border-b border-[var(--color-rule)] last:border-b-0">
                <td className="py-2.5 font-mono text-sm text-[var(--color-ink)]">{c.provider}</td>
                <td className="py-2.5 text-sm text-[var(--color-ink-muted)]">{c.label ?? "—"}</td>
                <td className="py-2.5 font-mono text-sm text-[var(--color-ink-muted)]">
                  ••••{c.last4}
                </td>
                <td className="py-2.5 text-right">
                  <form action={deleteProviderKeyAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <button
                      type="submit"
                      className="text-xs text-[var(--color-accent)] hover:underline"
                    >
                      Delete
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
