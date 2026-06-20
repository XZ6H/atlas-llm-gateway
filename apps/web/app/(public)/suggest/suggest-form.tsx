"use client"

import { useState } from "react"

type Kind = "new_model" | "inaccuracy"

const inputClass =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)] outline-none focus:border-[var(--color-rule-strong)] transition-colors"

export function SuggestForm() {
  const [kind, setKind] = useState<Kind>("new_model")
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus("sending")
    const form = new FormData(e.currentTarget)
    const body =
      kind === "new_model"
        ? {
            type: "new_model",
            modelName: form.get("modelName"),
            referenceUrl: form.get("referenceUrl"),
            notes: form.get("notes") || undefined,
          }
        : {
            type: "inaccuracy",
            modelSlug: form.get("modelSlug"),
            field: form.get("field"),
            correction: form.get("correction"),
            sourceUrl: form.get("sourceUrl") || undefined,
          }

    try {
      const res = await fetch("/api/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      setStatus(res.ok ? "sent" : "error")
    } catch {
      setStatus("error")
    }
  }

  if (status === "sent") {
    return (
      <div className="border border-[var(--color-rule)] bg-[var(--color-paper-raised)] p-8 text-center rounded-[var(--radius-md)]">
        <p className="font-display text-xl text-[var(--color-ink)]">Received — thank you.</p>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          Suggestions are reviewed by a human before anything is published.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      {/* Kind toggle */}
      <div className="flex gap-2">
        {(
          [
            { value: "new_model", label: "New model" },
            { value: "inaccuracy", label: "Report an inaccuracy" },
          ] as const
        ).map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            className={`rounded-[var(--radius-sm)] border px-4 py-1.5 font-mono text-xs transition-colors ${
              kind === value
                ? "border-[var(--color-rule-strong)] bg-[var(--color-ink)] text-[var(--color-paper)]"
                : "border-[var(--color-rule)] text-[var(--color-ink-muted)] hover:border-[var(--color-rule-strong)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {kind === "new_model" ? (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="section-label">Model name *</span>
            <input
              name="modelName"
              required
              maxLength={200}
              placeholder="e.g. Qwen3-Max"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="section-label">Official reference URL *</span>
            <input
              name="referenceUrl"
              type="url"
              required
              placeholder="https://… (announcement or docs)"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="section-label">Notes</span>
            <textarea name="notes" maxLength={1000} rows={3} className={inputClass} />
          </label>
        </>
      ) : (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="section-label">Model slug *</span>
            <input
              name="modelSlug"
              required
              maxLength={100}
              placeholder="e.g. claude-opus-4-8"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="section-label">Field *</span>
            <input
              name="field"
              required
              maxLength={100}
              placeholder="e.g. contextWindow, pricing"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="section-label">Correction *</span>
            <textarea name="correction" required maxLength={2000} rows={3} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="section-label">Source URL</span>
            <input name="sourceUrl" type="url" placeholder="https://…" className={inputClass} />
          </label>
        </>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="self-start rounded-[var(--radius-md)] bg-[var(--color-ink)] px-6 py-2.5 text-sm font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        {status === "sending" ? "Sending…" : "Submit"}
      </button>

      {status === "error" && (
        <p className="text-sm text-[var(--color-accent)]">
          Something went wrong — check required fields and try again.
        </p>
      )}
    </form>
  )
}
