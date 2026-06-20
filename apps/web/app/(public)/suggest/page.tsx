import type { Metadata } from "next"
import { SuggestForm } from "./suggest-form"

export const metadata: Metadata = {
  title: "Suggest a Model",
  description: "Suggest a model to add to the atlas, or report an inaccuracy in an entry.",
}

export default function SuggestPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-4xl text-[var(--color-ink)] sm:text-5xl">Suggest</h1>
      <p className="mt-2 text-[var(--color-ink-muted)]">
        Missing model? Out-of-date price? Send it in — with a source, of course.
      </p>
      <div className="mt-8">
        <SuggestForm />
      </div>
    </div>
  )
}
