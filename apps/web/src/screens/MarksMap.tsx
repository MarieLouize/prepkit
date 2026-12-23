import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BackLink, Button, Card } from '../components/ui'
import { BottomSheet, ErrorState } from '../components/primitives'
import {
  Brain,
  ChevronDown,
  GraduationCap,
  Lightbulb,
  ListChecks,
} from '../components/icons'
import { lessonForTopic } from '../data/mock'
import { subjectBySlug, subjectsForCodes } from '../data/subjects'
import { isAuthored, syllabusFor } from '../data/syllabus'
import { slugify } from '../lib/slug'
import { useAuthStore } from '../state/authStore'
import { api } from '../lib/api'

const headingMap: Record<string, string> = {
  'The big idea': 'Overview',
  'What JAMB tests': 'What JAMB asks',
  'Common trap': 'Watch out',
}

export default function MarksMap({ subject }: { subject?: string }) {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [expanded, setExpanded] = useState<string | null>(null)
  const [summaryTopic, setSummaryTopic] = useState<string | null>(null)

  const codes = profile.subjects.length ? profile.subjects : ['ENG', 'BIO', 'CHE', 'PHY']
  const activeSubjects = subjectsForCodes(codes)
  const meta = subjectBySlug(subject ?? 'biology') ?? activeSubjects[0] ?? subjectBySlug('biology')!
  const authored = realUser || isAuthored(meta.code)
  const topicsQuery = useQuery({
    queryKey: ['topics', meta.code],
    queryFn: () => api.content.topics(meta.code),
    enabled: realUser,
  })
  const progressQuery = useQuery({
    queryKey: ['progress'],
    queryFn: api.progress.get,
    enabled: realUser,
  })
  const topics = useMemo(() => {
    if (!realUser) return syllabusFor(meta.code)
    return (topicsQuery.data ?? []).map((topic) => {
      const accuracy = (progressQuery.data?.weakTopics ?? []).find(
        (item) => item.topicId === topic.id,
      )?.accuracy
      return {
        id: topic.id,
        topic: topic.title,
        yieldPct: topic.yieldPct,
        questions: topic.totalQuestions,
        mastery: Math.round(accuracy ?? 0),
      }
    })
  }, [meta.code, progressQuery.data?.weakTopics, realUser, topicsQuery.data])
  const summaryTopicMatch = topics.find((topic) => topic.topic === summaryTopic) as
    | { id?: string }
    | undefined
  const summaryId = realUser && typeof summaryTopicMatch?.id === 'string' ? summaryTopicMatch.id : ''
  const summaryQuery = useQuery({
    queryKey: ['topic', summaryId],
    queryFn: () => api.content.topic(summaryId),
    enabled: realUser && Boolean(summaryId),
  })

  function topicSlug(topic: { id?: string; topic: string }) {
    return realUser && topic.id ? topic.id : slugify(topic.topic)
  }

  function openSubject(slug: string) {
    navigate(slug === 'biology' ? '/marks-map' : `/marks-map/${slug}`)
  }

  function learn(topic: { id?: string; topic: string }) {
    navigate(`/learn/${meta.slug}?topic=${topicSlug(topic)}`)
  }

  function quiz(topic: { id?: string; topic: string }) {
    navigate(`/quiz/${topicSlug(topic)}`)
  }

  function flashcards(topic: { id?: string; topic: string }) {
    navigate(`/flashcards/${topicSlug(topic)}`)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-28 pt-5 lg:max-w-5xl lg:px-8 lg:pb-10">
      <BackLink label="Learn" onClick={() => navigate('/learn')} />

      <div>
        <p className="lab">Repeated Topics</p>
        <h1 className="mt-1 text-[28px]">{meta.name} syllabus</h1>
        <p className="mt-1 text-sm font-bold text-ink-600">
          Every topic in one place. Open a summary, quiz, flashcards or the full lesson.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {activeSubjects.map((item) => (
          <button
            key={item.code}
            type="button"
            className="chip"
            aria-pressed={item.slug === meta.slug}
            onClick={() => openSubject(item.slug)}
          >
            {item.name}
          </button>
        ))}
      </div>

      {realUser && (topicsQuery.isError || progressQuery.isError) && (
        <Card>
          <ErrorState
            title="Could not load this syllabus"
            description="Check your connection and try again."
            onRetry={() => {
              void topicsQuery.refetch()
              void progressQuery.refetch()
            }}
          />
        </Card>
      )}
      {realUser && topicsQuery.isLoading && (
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading topics…</p>
        </Card>
      )}

      {authored ? (
        <p className="text-[12px] font-bold text-ink-600">
          Start with the topics JAMB asks most. Yield is the share of recent questions on a topic.
        </p>
      ) : (
        <Card style={{ background: 'var(--pk-butter-300)' }}>
          <p className="text-sm font-bold text-ink-900/80">
            This syllabus is a preview. Lessons and practice for {meta.name} are coming soon — start
            with Biology to build your streak.
          </p>
        </Card>
      )}

      <section className="grid gap-2 lg:grid-cols-2">
        <div className="flex items-end justify-between lg:col-span-2">
          <h2 className="text-[22px]">Syllabus</h2>
          <span className="lab">{topics.length} topics</span>
        </div>

        {topics.map((topic, i) => {
          const open = expanded === topic.topic
          return (
            <div
              key={topic.topic}
              className="overflow-hidden rounded-jf-md border-2 border-line bg-paper-50 shadow-lip"
            >
              <button
                type="button"
                className="flex w-full items-center gap-3 p-3 text-left"
                aria-expanded={open}
                onClick={() => setExpanded(open ? null : topic.topic)}
              >
                <span
                  className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-line text-[13px] font-extrabold"
                  style={{ background: meta.colorVar }}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[16px] font-bold">{topic.topic}</b>
                  <span className="block text-[12px] font-bold text-ink-600">
                    {authored
                      ? `${topic.yieldPct ?? 0}% of marks · ${topic.questions ?? 0} past questions`
                      : 'Syllabus topic'}
                  </span>
                  {authored && (
                    <div className="bar mt-1.5" aria-hidden="true">
                      <i style={{ width: `${topic.mastery ?? 0}%` }} />
                    </div>
                  )}
                </span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 200ms' }}
                />
              </button>

              {open && (
                <div className="border-t border-cream-200 p-3">
                  {authored ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-jf-sm border-2 border-line bg-paper-50 px-3 py-2 text-[13px] font-extrabold shadow-lip"
                        onClick={() => setSummaryTopic(topic.topic)}
                      >
                        <Lightbulb size={15} aria-hidden="true" /> Summary
                      </button>
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-jf-sm border-2 border-line bg-paper-50 px-3 py-2 text-[13px] font-extrabold shadow-lip"
                        onClick={() => quiz(topic)}
                      >
                        <ListChecks size={15} aria-hidden="true" /> Quiz
                      </button>
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-jf-sm border-2 border-line bg-paper-50 px-3 py-2 text-[13px] font-extrabold shadow-lip"
                        onClick={() => flashcards(topic)}
                      >
                        <Brain size={15} aria-hidden="true" /> Flashcards
                      </button>
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-jf-sm border-2 border-line bg-paper-50 px-3 py-2 text-[13px] font-extrabold shadow-lip"
                        onClick={() => learn(topic)}
                      >
                        <GraduationCap size={15} aria-hidden="true" /> Learn
                      </button>
                    </div>
                  ) : (
                    <p className="text-[12px] font-bold text-ink-600">
                      Lessons and practice for this topic are coming soon.
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </section>

      <BottomSheet
        open={summaryTopic !== null}
        onOpenChange={(open) => !open && setSummaryTopic(null)}
        title={summaryTopic ?? 'Summary'}
      >
        {summaryTopic && (
          <div className="grid gap-3">
            {realUser ? (
              summaryQuery.isLoading ? (
                <p className="text-sm font-bold text-ink-600">Loading summary…</p>
              ) : (
                <>
                  {(summaryQuery.data?.learningObjectives ?? []).slice(0, 5).map((objective) => (
                    <div key={objective}>
                      <p className="lab">Objective</p>
                      <p className="mt-1 text-sm font-semibold">{objective}</p>
                    </div>
                  ))}
                  {(summaryQuery.data?.subtopics ?? []).slice(0, 4).map((subtopic, i) => (
                    <div key={`${subtopic.title ?? 'sub'}-${i}`}>
                      <p className="lab">{subtopic.title ?? 'Subtopic'}</p>
                      <p className="mt-1 text-sm font-semibold">
                        {(subtopic.details ?? []).join(' ') ||
                          (subtopic.learningObjectives ?? []).join(' ') ||
                          'Review this subtopic with practice questions.'}
                      </p>
                    </div>
                  ))}
                </>
              )
            ) : (
              lessonForTopic(summaryTopic).sections.map((section) => (
                <div key={section.heading}>
                  <p className="lab">{headingMap[section.heading] ?? section.heading}</p>
                  <p className="mt-1 text-sm font-semibold">{section.body}</p>
                </div>
              ))
            )}
            <div className="pair pt-1">
              <Button
                variant="neutral"
                onClick={() => {
                  const topic = topics.find((item) => item.topic === summaryTopic)
                  if (topic) quiz(topic)
                  setSummaryTopic(null)
                }}
              >
                Quiz
              </Button>
              <Button
                onClick={() => {
                  const topic = topics.find((item) => item.topic === summaryTopic)
                  if (topic) learn(topic)
                  setSummaryTopic(null)
                }}
              >
                Learn
              </Button>
            </div>
          </div>
        )}
      </BottomSheet>
    </main>
  )
}
