/** $/Mtok price: whole dollars bare, fractions to 2 decimals. Accepts DB numeric strings. */
export function formatPrice(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value
  if (Number.isInteger(n)) return `$${n}`
  return `$${n.toFixed(2)}`
}

/** Token counts: 200000 → "200K", 1000000 → "1M". */
export function formatContext(tokens: number | null | undefined): string {
  if (tokens == null) return "—"
  if (tokens >= 1_000_000) {
    const m = tokens / 1_000_000
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`
  }
  if (tokens >= 1_000) {
    const k = tokens / 1_000
    return `${Number.isInteger(k) ? k : k.toFixed(0)}K`
  }
  return String(tokens)
}

/** ISO date string → "Jan 15, 2026". */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(`${iso}T00:00:00Z`)
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
}
