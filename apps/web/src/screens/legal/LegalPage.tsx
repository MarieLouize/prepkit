import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../../components/ui'
import { PageHeader } from '../../components/primitives'

export interface LegalSection {
  title: string
  body: ReactNode
}

function anchor(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export default function LegalPage({
  eyebrow,
  title,
  updated,
  intro,
  sections,
  backLabel = 'About',
  onBack,
  contact,
}: {
  eyebrow: string
  title: string
  updated: string
  intro?: string
  sections: LegalSection[]
  backLabel?: string
  onBack?: () => void
  contact: string
}) {
  const navigate = useNavigate()
  const goBack = onBack ?? (() => navigate('/about'))

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-4xl lg:px-8">
      <PageHeader
        title={title}
        subtitle={`${eyebrow} · Last updated ${updated}`}
        backLabel={backLabel}
        onBack={goBack}
      />

      {intro && (
        <Card>
          <p className="text-sm text-ink-600">{intro}</p>
        </Card>
      )}

      <div className="lg:grid lg:grid-cols-[220px_1fr] lg:items-start lg:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-6 rounded-jf-md border-2 border-line bg-paper-50 p-4">
            <p className="lab">On this page</p>
            <ul className="mt-2 grid gap-1 text-sm font-bold text-ink-600">
              {sections.map((section) => (
                <li key={section.title}>
                  <a href={`#${anchor(section.title)}`} className="hover:text-ink-900">
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <article className="grid gap-4">
          {sections.map((section) => (
            <Card key={section.title} id={anchor(section.title)}>
              <h2 className="text-[18px]">{section.title}</h2>
              <div className="mt-1 space-y-2 text-sm text-ink-600">{section.body}</div>
            </Card>
          ))}

          <Card>
            <p className="lab">Contact</p>
            <p className="mt-1 text-sm text-ink-600">{contact}</p>
          </Card>
        </article>
      </div>
    </main>
  )
}
