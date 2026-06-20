import { logoutAction } from "@/lib/actions/auth"
import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: { default: "Admin — Model Atlas", template: "%s — Admin | Model Atlas" },
  robots: { index: false, follow: false },
}

const NAV = [
  { href: "/admin/models", label: "Models" },
  { href: "/admin/models/new", label: "Add Model" },
  { href: "/admin/models/drafts", label: "Summary Drafts" },
] as const

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--color-paper)]">
      {/* Admin header bar */}
      <div className="border-b border-[var(--color-rule)] bg-[var(--color-paper-raised)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="font-display text-sm text-[var(--color-ink)]">
              Model Atlas
            </Link>
            <span className="section-label">Admin</span>
          </div>
          <nav className="flex items-center gap-4">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
              >
                {item.label}
              </Link>
            ))}
            <form action={logoutAction}>
              <button
                type="submit"
                className="text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
              >
                Logout
              </button>
            </form>
          </nav>
        </div>
      </div>
      {children}
    </div>
  )
}
