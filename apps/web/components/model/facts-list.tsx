import { CiteLink } from "@/components/ui/cite-link"

type Fact = {
  id: string
  fact: string
  category: "changelog" | "capability" | "trivia"
  sourceUrl: string
}

export function FactsList({ facts }: { facts: Fact[] }) {
  return (
    <ul className="flex flex-col">
      {facts.map((f) => (
        <li
          key={f.id}
          className="flex items-baseline gap-3 border-b border-[var(--color-rule)] py-2.5 last:border-b-0"
        >
          <span className="section-label w-20 shrink-0">{f.category}</span>
          <span className="text-sm leading-relaxed text-[var(--color-ink)]">
            {f.fact}
            <CiteLink href={f.sourceUrl} />
          </span>
        </li>
      ))}
    </ul>
  )
}
