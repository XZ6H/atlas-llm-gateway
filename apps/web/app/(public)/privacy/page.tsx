import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Privacy Policy",
  robots: { index: false, follow: false },
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl text-[var(--color-ink)]">Privacy Policy</h1>
      <p className="mt-4 text-[var(--color-ink-muted)]">
        Model Atlas does not require accounts and collects no personal data beyond standard,
        privacy-respecting aggregate analytics. Full policy to be published before launch.
      </p>
    </div>
  )
}
