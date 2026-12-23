import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BackLink, Button, Card, PastelHeader } from '../components/ui'
import { EmptyState, ErrorState } from '../components/primitives'
import { Brain, ChevronRight } from '../components/icons'
import { biologyMarksMap } from '../data/mock'
import { subjectsForCodes } from '../data/subjects'
import { slugify } from '../lib/slug'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

export default function FlashcardsHub() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo

  const topicsQuery = useQuery({
    queryKey: ['topics', 'flashcards'],
    queryFn: () => api.content.topics(),
    enabled: realUser,
  })

  const activeSubjects = subjectsForCodes(profile.subjects)
  const sections = activeSubjects
    .map((meta) => {
      const topics = realUser
        ? (topicsQuery.data ?? [])
            .filter((topic) => topic.subject === meta.code)
            .map((topic) => ({ id: topic.id, title: topic.title }))
        : meta.code === 'BIO'
          ? biologyMarksMap.map((topic) => ({
              id: slugify(topic.topic),
              title: topic.topic,
            }))
          : []
      return { meta, topics }
    })
    .filter((section) => section.topics.length > 0)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-4xl lg:pb-10">
      <PastelHeader compact title="Flashcards" subtitle="Quick recall by topic" tone="lilac" />

      <div className="flex flex-col gap-4 px-5 pt-3 lg:px-8">
        <BackLink label="Practice" onClick={() => navigate('/practice')} />

        {realUser && topicsQuery.isLoading && (
          <Card>
            <p className="text-sm font-bold text-ink-600">Loading flashcard topics…</p>
          </Card>
        )}

        {realUser && topicsQuery.isError && (
          <Card>
            <ErrorState
              title="Could not load flashcard topics"
              description="Check your connection and try again."
              onRetry={() => void topicsQuery.refetch()}
            />
          </Card>
        )}

        {!(realUser && (topicsQuery.isLoading || topicsQuery.isError)) && sections.length === 0 && (
          <Card>
            <EmptyState
              icon={<Brain size={26} aria-hidden="true" />}
              title="No flashcard topics yet"
              description="Pick subjects with available topics, then come back here."
              action={<Button onClick={() => navigate('/learn')}>Open Learn</Button>}
            />
          </Card>
        )}

        {sections.map(({ meta, topics }) => (
          <section key={meta.code} className="grid gap-2">
            <div className="flex items-end justify-between">
              <h2 className="text-[20px]">{meta.name}</h2>
              <span className="lab">{topics.length} topics</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {topics.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  className="sc"
                  onClick={() => navigate(`/flashcards/${topic.id}`)}
                >
                  <span
                    className="bd"
                    style={{ background: meta.colorVar, fontSize: 18 }}
                    aria-hidden="true"
                  >
                    {meta.emoji}
                  </span>
                  <span className="t">
                    <b>{topic.title}</b>
                    <span>Flashcard deck</span>
                  </span>
                  <span className="pc">
                    <ChevronRight size={18} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
