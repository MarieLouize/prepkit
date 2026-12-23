import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BackLink, Card, PastelHeader } from '../components/ui'
import { EmptyState, ErrorState, SegmentedControl } from '../components/primitives'
import { ChevronRight } from '../components/icons'
import { PAPER_QUESTION_COUNT, pastPapers } from '../data/pastPapers'
import { subjectMeta, subjectsForCodes } from '../data/subjects'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

export default function PastPapers() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const activeSubjects = subjectsForCodes(profile.subjects)
  const [selected, setSelected] = useState(activeSubjects[0]?.code ?? 'ENG')
  const [count, setCount] = useState('20')
  const selectedMeta = subjectMeta(selected)

  const yearsQuery = useQuery({
    queryKey: ['practice', 'years', selected],
    queryFn: () => api.practice.years(selected),
    enabled: realUser && Boolean(selected),
  })

  const years = realUser
    ? (yearsQuery.data ?? [])
    : selected === 'BIO'
      ? pastPapers.map((paper) => ({ year: paper.year, count: PAPER_QUESTION_COUNT }))
      : []

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-4xl lg:pb-10">
      <PastelHeader
        compact
        title="Paper Rush"
        subtitle="Past exams by subject and year"
        tone="butter"
      />

      <div className="flex flex-col gap-4 px-5 pt-3 lg:px-8">
        <BackLink label="Practice" onClick={() => navigate('/practice')} />

        <Card style={{ background: 'var(--pk-lilac-300)' }}>
          <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
            Past question runs
          </p>
          <p className="mt-1 text-sm font-bold text-ink-900/75">
            Pick a subject and year to sit a set of real past questions. You get an instant score
            and explanations at the end.
          </p>
        </Card>

        <div>
          <p className="lab">Subject</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {activeSubjects.map((subject) => (
              <button
                key={subject.code}
                type="button"
                className="chip"
                aria-pressed={selected === subject.code}
                onClick={() => setSelected(subject.code)}
              >
                {subject.emoji} {subject.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="lab">Questions per paper</p>
          <div className="mt-2">
            <SegmentedControl
              label="Questions per paper"
              value={count}
              onChange={setCount}
              options={[
                { value: '10', label: '10' },
                { value: '20', label: '20' },
                { value: '50', label: '50' },
              ]}
            />
          </div>
        </div>

        <section className="grid gap-2">
          <div className="flex items-end justify-between">
            <h2 className="text-[20px]">{selectedMeta?.name ?? selected} papers</h2>
            <span className="lab">{years.length} papers</span>
          </div>

          {realUser && yearsQuery.isLoading && (
            <Card>
              <p className="text-sm font-bold text-ink-600">Loading papers…</p>
            </Card>
          )}

          {realUser && yearsQuery.isError && (
            <Card>
              <ErrorState
                title="Could not load past papers"
                description="Check your connection and try again."
                onRetry={() => void yearsQuery.refetch()}
              />
            </Card>
          )}

          {!(realUser && (yearsQuery.isLoading || yearsQuery.isError)) && years.length === 0 && (
            <Card>
              <EmptyState
                title="No past papers yet"
                description={
                  realUser
                    ? `No past questions are available for ${selectedMeta?.name ?? selected} yet.`
                    : 'Sign in to access past papers for all subjects.'
                }
                action={
                  realUser ? (
                    <button type="button" className="btn pk" onClick={() => navigate('/practice')}>
                      Back to Practice
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={() => navigate('/login')}>
                      Log in
                    </button>
                  )
                }
              />
            </Card>
          )}

          {!(realUser && (yearsQuery.isLoading || yearsQuery.isError)) &&
            years.map((paper) => (
              <button
                key={paper.year}
                type="button"
                className="sc"
                onClick={() => navigate(`/papers/${selected}/${paper.year}?count=${count}`)}
              >
                <span
                  className="bd"
                  style={{ background: 'var(--pk-butter-300)', fontSize: 20 }}
                  aria-hidden="true"
                >
                  📝
                </span>
                <span className="t">
                  <b>{paper.year} paper</b>
                  <span>
                    {selectedMeta?.name ?? selected} · {paper.count} questions available
                  </span>
                </span>
                <span className="pc">
                  <ChevronRight size={18} aria-hidden="true" />
                </span>
              </button>
            ))}
        </section>
      </div>
    </main>
  )
}
