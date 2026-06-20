import { CiteLink } from "@/components/ui/cite-link"
import { formatDate } from "@/lib/utils/format"
import Link from "next/link"

type LifecycleBannerProps = {
  status: "active" | "deprecated" | "retired"
  deprecationDate: string | null
  retirementDate: string | null
  migrationTargetSlug: string | null
  migrationTargetName: string | null
  sourceUrl: string | null
}

/**
 * The deprecation tracker, surfaced where it matters: a banner on the profile
 * of any model that is no longer safe to build on.
 */
export function LifecycleBanner({
  status,
  deprecationDate,
  retirementDate,
  migrationTargetSlug,
  migrationTargetName,
  sourceUrl,
}: LifecycleBannerProps) {
  if (status === "active") return null

  const isRetired = status === "retired"

  return (
    <aside
      data-testid="lifecycle-banner"
      className={`border-l-2 px-4 py-3 ${
        isRetired
          ? "border-[var(--color-retired)] bg-[var(--color-paper-sunken)]"
          : "border-[var(--color-deprecated)] bg-[var(--color-paper-sunken)]"
      }`}
    >
      <p className="text-sm text-[var(--color-ink)]">
        <span className="font-semibold">
          {isRetired ? "This model is retired." : "This model is deprecated."}
        </span>{" "}
        {isRetired ? (
          <>
            It was shut down{retirementDate ? ` on ${formatDate(retirementDate)}` : ""}
            {deprecationDate ? ` after being deprecated on ${formatDate(deprecationDate)}` : ""}.
          </>
        ) : (
          <>
            {deprecationDate ? `Deprecated ${formatDate(deprecationDate)}. ` : ""}
            {retirementDate
              ? `Scheduled shutdown: ${formatDate(retirementDate)}.`
              : "No shutdown date announced yet."}
          </>
        )}
        <CiteLink href={sourceUrl} />
      </p>
      {migrationTargetSlug && migrationTargetName && (
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Recommended replacement:{" "}
          <Link
            href={`/models/${migrationTargetSlug}`}
            className="font-medium text-[var(--color-accent)] hover:underline underline-offset-2"
          >
            {migrationTargetName}
          </Link>
        </p>
      )}
    </aside>
  )
}
