"use client"

import { useState } from "react"

async function go(endpoint: string, setBusy: (b: boolean) => void, setErr: (s: string) => void) {
  setBusy(true)
  setErr("")
  try {
    const res = await fetch(endpoint, { method: "POST" })
    const json = (await res.json()) as { url?: string; error?: string }
    if (json.url) {
      window.location.href = json.url
      return
    }
    setErr(json.error ?? "Something went wrong.")
  } catch {
    setErr("Network error.")
  } finally {
    setBusy(false)
  }
}

export function UpgradeButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => go("/api/billing/checkout", setBusy, setErr)}
        className={
          className ??
          "rounded-[var(--radius-md)] bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        }
      >
        {busy ? "…" : "Upgrade to Pro"}
      </button>
      {err && <span className="text-xs text-[var(--color-accent)]">{err}</span>}
    </span>
  )
}

export function ManageBillingButton() {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => go("/api/billing/portal", setBusy, setErr)}
        className="rounded-[var(--radius-md)] border border-[var(--color-rule-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-paper-raised)] disabled:opacity-50"
      >
        {busy ? "…" : "Manage billing"}
      </button>
      {err && <span className="text-xs text-[var(--color-accent)]">{err}</span>}
    </span>
  )
}
