"use client"

import type { ModelFormState } from "@/lib/actions/models"
import { useActionState } from "react"

type ModelFormValues = {
  id?: string
  slug?: string
  name?: string
  apiModelId?: string | null
  lab?: string
  family?: string
  status?: "active" | "deprecated" | "retired"
  releaseDate?: string | null
  knowledgeCutoff?: string | null
  contextWindow?: number | null
  maxOutput?: number | null
  license?: "proprietary" | "open_weights"
  summary?: string | null
  announcementUrl?: string | null
  docsUrl?: string | null
  deprecationDate?: string | null
  retirementDate?: string | null
  migrationTargetSlug?: string | null
  lifecycleSourceUrl?: string | null
}

const inputClass =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)] outline-none focus:border-[var(--color-rule-strong)] transition-colors"

function Field({
  label,
  name,
  error,
  children,
}: { label: string; name: string; error?: string[] | undefined; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5" htmlFor={name}>
      <span className="section-label">{label}</span>
      {children}
      {error && <span className="text-xs text-[var(--color-accent)]">{error[0]}</span>}
    </label>
  )
}

export function ModelForm({
  action,
  initial = {},
  submitLabel,
  showPricingBlock = false,
}: {
  action: (prev: ModelFormState, formData: FormData) => Promise<ModelFormState>
  initial?: ModelFormValues
  submitLabel: string
  showPricingBlock?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, {})

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Slug *" name="slug" error={state.fieldErrors?.slug}>
          <input
            id="slug"
            name="slug"
            required
            defaultValue={initial.slug ?? ""}
            readOnly={!!initial.id}
            placeholder="claude-opus-4-8"
            className={`${inputClass} ${initial.id ? "opacity-60" : ""}`}
          />
        </Field>
        <Field label="Name *" name="name" error={state.fieldErrors?.name}>
          <input
            id="name"
            name="name"
            required
            defaultValue={initial.name ?? ""}
            placeholder="Claude Opus 4.8"
            className={inputClass}
          />
        </Field>
        <Field label="API model id" name="apiModelId" error={state.fieldErrors?.apiModelId}>
          <input
            id="apiModelId"
            name="apiModelId"
            defaultValue={initial.apiModelId ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Lab *" name="lab" error={state.fieldErrors?.lab}>
          <input
            id="lab"
            name="lab"
            required
            defaultValue={initial.lab ?? ""}
            placeholder="Anthropic"
            className={inputClass}
          />
        </Field>
        <Field label="Family *" name="family" error={state.fieldErrors?.family}>
          <input
            id="family"
            name="family"
            required
            defaultValue={initial.family ?? ""}
            placeholder="Claude"
            className={inputClass}
          />
        </Field>
        <Field label="Status" name="status" error={state.fieldErrors?.status}>
          <select
            id="status"
            name="status"
            defaultValue={initial.status ?? "active"}
            className={inputClass}
          >
            <option value="active">active</option>
            <option value="deprecated">deprecated</option>
            <option value="retired">retired</option>
          </select>
        </Field>
        <Field label="Release date" name="releaseDate" error={state.fieldErrors?.releaseDate}>
          <input
            id="releaseDate"
            name="releaseDate"
            type="date"
            defaultValue={initial.releaseDate ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="Knowledge cutoff"
          name="knowledgeCutoff"
          error={state.fieldErrors?.knowledgeCutoff}
        >
          <input
            id="knowledgeCutoff"
            name="knowledgeCutoff"
            defaultValue={initial.knowledgeCutoff ?? ""}
            placeholder="Jan 2026"
            className={inputClass}
          />
        </Field>
        <Field
          label="Context window (tokens)"
          name="contextWindow"
          error={state.fieldErrors?.contextWindow}
        >
          <input
            id="contextWindow"
            name="contextWindow"
            type="number"
            defaultValue={initial.contextWindow ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Max output (tokens)" name="maxOutput" error={state.fieldErrors?.maxOutput}>
          <input
            id="maxOutput"
            name="maxOutput"
            type="number"
            defaultValue={initial.maxOutput ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="License" name="license" error={state.fieldErrors?.license}>
          <select
            id="license"
            name="license"
            defaultValue={initial.license ?? "proprietary"}
            className={inputClass}
          >
            <option value="proprietary">proprietary</option>
            <option value="open_weights">open weights</option>
          </select>
        </Field>
        <Field
          label="Announcement URL"
          name="announcementUrl"
          error={state.fieldErrors?.announcementUrl}
        >
          <input
            id="announcementUrl"
            name="announcementUrl"
            type="url"
            defaultValue={initial.announcementUrl ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="Docs URL (cites spec facts)"
          name="docsUrl"
          error={state.fieldErrors?.docsUrl}
        >
          <input
            id="docsUrl"
            name="docsUrl"
            type="url"
            defaultValue={initial.docsUrl ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        label="Summary (human-reviewed before publishing)"
        name="summary"
        error={state.fieldErrors?.summary}
      >
        <textarea
          id="summary"
          name="summary"
          rows={4}
          defaultValue={initial.summary ?? ""}
          className={inputClass}
        />
      </Field>

      {/* Lifecycle block */}
      <fieldset className="section-rule grid grid-cols-1 gap-5 pt-4 sm:grid-cols-2">
        <legend className="section-label mb-2">Lifecycle</legend>
        <Field
          label="Deprecation date"
          name="deprecationDate"
          error={state.fieldErrors?.deprecationDate}
        >
          <input
            id="deprecationDate"
            name="deprecationDate"
            type="date"
            defaultValue={initial.deprecationDate ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="Retirement date"
          name="retirementDate"
          error={state.fieldErrors?.retirementDate}
        >
          <input
            id="retirementDate"
            name="retirementDate"
            type="date"
            defaultValue={initial.retirementDate ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="Migration target slug"
          name="migrationTargetSlug"
          error={state.fieldErrors?.migrationTargetSlug}
        >
          <input
            id="migrationTargetSlug"
            name="migrationTargetSlug"
            defaultValue={initial.migrationTargetSlug ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="Lifecycle source URL"
          name="lifecycleSourceUrl"
          error={state.fieldErrors?.lifecycleSourceUrl}
        >
          <input
            id="lifecycleSourceUrl"
            name="lifecycleSourceUrl"
            type="url"
            defaultValue={initial.lifecycleSourceUrl ?? ""}
            className={inputClass}
          />
        </Field>
      </fieldset>

      {/* Optional first pricing snapshot (create only) */}
      {showPricingBlock && (
        <fieldset className="section-rule grid grid-cols-1 gap-5 pt-4 sm:grid-cols-2">
          <legend className="section-label mb-2">
            First pricing snapshot (optional — needs source)
          </legend>
          <Field
            label="Input $/Mtok"
            name="pricingInputPerMtok"
            error={state.fieldErrors?.pricingInputPerMtok}
          >
            <input
              id="pricingInputPerMtok"
              name="pricingInputPerMtok"
              type="number"
              step="0.0001"
              className={inputClass}
            />
          </Field>
          <Field
            label="Output $/Mtok"
            name="pricingOutputPerMtok"
            error={state.fieldErrors?.pricingOutputPerMtok}
          >
            <input
              id="pricingOutputPerMtok"
              name="pricingOutputPerMtok"
              type="number"
              step="0.0001"
              className={inputClass}
            />
          </Field>
          <Field
            label="Effective date"
            name="pricingEffectiveDate"
            error={state.fieldErrors?.pricingEffectiveDate}
          >
            <input
              id="pricingEffectiveDate"
              name="pricingEffectiveDate"
              type="date"
              className={inputClass}
            />
          </Field>
          <Field
            label="Pricing source URL"
            name="pricingSourceUrl"
            error={state.fieldErrors?.pricingSourceUrl}
          >
            <input
              id="pricingSourceUrl"
              name="pricingSourceUrl"
              type="url"
              className={inputClass}
            />
          </Field>
        </fieldset>
      )}

      {state.error && <p className="text-sm text-[var(--color-accent)]">{state.error}</p>}
      {state.success && <p className="text-sm text-[var(--color-active)]">Saved.</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-[var(--radius-md)] bg-[var(--color-ink)] px-6 py-2.5 text-sm font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  )
}
