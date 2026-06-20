import { createModelAction } from "@/lib/actions/models"
import type { Metadata } from "next"
import { ModelForm } from "../model-form"

export const metadata: Metadata = { title: "Add Model" }

export default function NewModelPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-display text-2xl text-[var(--color-ink)]">Add Model</h1>
      <ModelForm action={createModelAction} submitLabel="Create model" showPricingBlock />
    </div>
  )
}
