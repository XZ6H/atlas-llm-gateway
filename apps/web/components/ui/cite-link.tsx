/**
 * The house signature: every sourced fact carries a superscript citation mark
 * linking to its source. Renders nothing when no source exists — per editorial
 * standards an unsourced figure should never have been rendered at all.
 */
export function CiteLink({
  href,
  label = "src",
}: { href: string | null | undefined; label?: string }) {
  if (!href) return null

  let domain = ""
  try {
    domain = new URL(href).hostname
  } catch {
    domain = href
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={`Source: ${domain}`}
      className="cite-mark"
    >
      [{label}]
    </a>
  )
}
