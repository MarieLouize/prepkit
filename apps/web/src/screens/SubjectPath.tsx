import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BackLink, Button, Card, PastelHeader } from '../components/ui'
import { Check, ChevronRight, Map } from '../components/icons'
import { BottomSheet, ErrorState } from '../components/primitives'
import TopicContent from '../components/TopicContent'
import { subjectBySlug, subjectMastery, topicEmoji } from '../data/subjects'
import { isAuthored, syllabusFor } from '../data/syllabus'
import { slugify } from '../lib/slug'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

type NodeState = 'mastered' | 'practicing' | 'learning' | 'new'

const stateStyle: Record<NodeState, { bg: string; label: string }> = {
  mastered: { bg: 'var(--pk-lime-300)', label: 'Mastered' },
  practicing: { bg: 'var(--pk-mint-300)', label: 'Practising' },
  learning: { bg: 'var(--pk-butter-300)', label: 'Learning' },
  new: { bg: 'var(--pk-paper-50)', label: 'Not started' },
}

function stateFor(mastery: number): NodeState {
  if (mastery >= 80) return 'mastered'
  if (mastery >= 50) return 'practicing'
  if (mastery > 0) return 'learning'
  return 'new'
}

const ROW = 168
const TOP = 14
const NODE = 64

export default function SubjectPath() {
  const navigate = useNavigate()
  const { subject = 'biology' } = useParams()
  const [searchParams] = useSearchParams()
  const [activeTopic, setActiveTopic] = useState<string | null>(() => {
    const initialMeta = subjectBySlug(subject)
    const slug = searchParams.get('topic')
    if (!initialMeta || !slug) return null
    return syllabusFor(initialMeta.code).find((t) => slugify(t.topic) === slug)?.topic ?? null
  })
  const meta = subjectBySlug(subject)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const topicsQuery = useQuery({
    queryKey: ['topics', meta?.code],
    queryFn: () => api.content.topics(meta!.code),
    enabled: realUser && Boolean(meta),
  })
  const progressQuery = useQuery({
    queryKey: ['progress'],
    queryFn: api.progress.get,
    enabled: realUser,
  })
  const realTopics = useMemo(
    () =>
      (topicsQuery.data ?? []).map((topic) => ({
        id: topic.id,
        topic: topic.title,
        yieldPct: topic.yieldPct,
        questions: topic.totalQuestions,
        mastery: Math.round(
          (progressQuery.data?.weakTopics ?? []).find((item) => item.topicId === topic.id)
            ?.accuracy ?? 0,
        ),
      })),
    [progressQuery.data?.weakTopics, topicsQuery.data],
  )

  if (!meta) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-28 pt-4 lg:max-w-5xl lg:px-8 lg:pb-10">
        <BackLink label="Learn" onClick={() => navigate('/learn')} />
        <Card className="text-center">
          <h1 className="text-[24px]">Subject not found</h1>
          <p className="mt-1 text-sm font-bold text-ink-600">We could not find that subject.</p>
          <div className="mt-3">
            <Button block onClick={() => navigate('/learn')}>
              Back to Learn
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  const authored = realUser || isAuthored(meta.code)
  const topics = realUser ? realTopics : syllabusFor(meta.code)

  // Non-authored subjects: syllabus preview + coming soon.
  if (!authored) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-3xl lg:pb-10">
        <PastelHeader title={meta.name} subtitle="Syllabus preview" tone={meta.tone} />
        <div className="flex flex-col gap-4 px-5 pt-4 lg:px-8">
          <BackLink label="Learn" onClick={() => navigate('/learn')} />
          <Card style={{ background: meta.colorVar }}>
            <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
              Coming soon
            </p>
            <h2 className="mt-1 text-[20px]">The {meta.name} path is being authored</h2>
            <p className="mt-1 text-sm font-bold text-ink-900/70">
              Here is what it will cover. Biology is fully playable today — start there to build
              your streak.
            </p>
            <div className="mt-3">
              <Button block variant="secondary" onClick={() => navigate('/learn/biology')}>
                Open Biology path
              </Button>
            </div>
          </Card>
          <section className="grid gap-2">
            <div className="flex items-end justify-between">
              <h2 className="text-[20px]">Syllabus preview</h2>
              <span className="lab">{topics.length} topics</span>
            </div>
            {topics.map((topic, i) => (
              <div
                key={topic.topic}
                className="flex items-center gap-3 rounded-jf-md border-2 border-cream-300 bg-paper-50 px-3 py-2.5"
              >
                <span
                  className="grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-line/20 text-[12px] font-extrabold text-ink-600"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <span className="flex-1 text-[14px] font-bold text-ink-600">{topic.topic}</span>
                <span className="pk-badge" style={{ background: 'var(--pk-cream-200)' }}>
                  Soon
                </span>
              </div>
            ))}
          </section>
        </div>
      </main>
    )
  }

  const nodes = topics
    .map((topic) => {
      const mastery = topic.mastery ?? 0
      return { ...topic, mastery, state: stateFor(mastery) }
    })
    .sort(
      (a, b) =>
        (b.yieldPct ?? 0) * (100 - b.mastery) - (a.yieldPct ?? 0) * (100 - a.mastery),
    )
  const nextIndex = nodes.findIndex((node) => node.mastery < 80)
  const nextNode = nextIndex >= 0 ? nodes[nextIndex] : undefined
  const masteredCount = nodes.filter((node) => node.state === 'mastered').length

  // SVG path through node centres (viewBox 320 wide, height in px)
  const height = nodes.length * ROW + 28
  const points = nodes.map((_, i) => ({
    x: i % 2 === 0 ? 83 : 237,
    y: TOP + i * ROW + NODE / 2,
  }))
  let pathD = ''
  points.forEach((point, i) => {
    if (i === 0) {
      pathD = `M ${point.x} ${point.y}`
    } else {
      const prev = points[i - 1] ?? point
      const midY = (prev.y + point.y) / 2
      pathD += ` C ${prev.x} ${midY}, ${point.x} ${midY}, ${point.x} ${point.y}`
    }
  })

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-5xl lg:pb-10">
      <PastelHeader
        compact
        title={`${meta.name} path`}
        subtitle={`${masteredCount} of ${nodes.length} mastered · ${subjectMastery(meta.code)}% mastery`}
        tone={meta.tone}
      />

      <div className="grid gap-4 px-5 pt-3 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6 lg:px-8">
        <div className="grid gap-4">
        {realUser && (topicsQuery.isError || progressQuery.isError) && (
          <Card>
            <ErrorState
              title="Could not load this subject path"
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
        <div className="flex items-center justify-between">
          <BackLink label="Learn" onClick={() => navigate('/learn')} />
          <button
            type="button"
            className="chip inline-flex items-center gap-1.5"
            onClick={() =>
              navigate(meta.slug === 'biology' ? '/marks-map' : `/marks-map/${meta.slug}`)
            }
          >
            <Map size={14} aria-hidden="true" />
            Reference
          </button>
        </div>

        {nextNode ? (
          <Card
            className="flex items-center gap-3"
            style={{ background: 'var(--pk-lime-300)', padding: '14px 16px' }}
          >
            <div className="min-w-0 flex-1">
              <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
                Next up
              </p>
              <h2 className="mt-0.5 truncate text-[18px]">{nextNode.topic}</h2>
              <p className="text-[12px] font-bold text-ink-900/70">
                {nextNode.mastery}% mastery · {nextNode.yieldPct ?? 0}% of marks
              </p>
            </div>
            <Button
              className="h-10 min-w-0 px-4 text-[14px]"
              variant="secondary"
              onClick={() => setActiveTopic(nextNode.topic)}
            >
              Open
            </Button>
          </Card>
        ) : (
          <Card
            className="flex items-center"
            style={{ background: 'var(--pk-lime-300)', padding: '14px 16px' }}
          >
            <div>
              <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
                All done
              </p>
              <h2 className="mt-0.5 text-[18px]">Every topic is mastered</h2>
              <p className="text-[12px] font-bold text-ink-900/70">
                Keep it fresh with review and mocks.
              </p>
            </div>
          </Card>
        )}

        {/* winding game-map path */}
        <section>
          <div className="mb-2 flex items-end justify-between">
            <h2 className="text-[20px]">Your path</h2>
            <span className="lab">Ordered by marks × gap</span>
          </div>
          <div className="mx-auto w-full max-w-[420px]">
            <div className="relative" style={{ height }}>
              <svg
                className="absolute inset-0 h-full w-full"
                viewBox={`0 0 320 ${height}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d={pathD}
                  fill="none"
                  stroke="var(--pk-line)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="1 9"
                  vectorEffect="non-scaling-stroke"
                  opacity="0.5"
                />
              </svg>

              {nodes.map((node, i) => {
                const isNext = i === nextIndex
                const style = stateStyle[node.state]
                const emoji = topicEmoji(node.topic)
                const rotate = i % 2 === 0 ? -4 : 4
                return (
                  <button
                    key={node.topic}
                    type="button"
                    className="absolute grid justify-items-center gap-2"
                    style={{
                      left: `${i % 2 === 0 ? 26 : 74}%`,
                      top: TOP + i * ROW,
                      width: 126,
                      transform: 'translateX(-50%)',
                    }}
                    aria-label={`${node.topic}: ${style.label}, ${node.mastery}% mastery${isNext ? ', next up' : ''}`}
                    onClick={() => setActiveTopic(node.topic)}
                  >
                    <span
                      className="relative grid place-items-center rounded-jf-md border-2 border-line"
                      style={{
                        width: NODE,
                        height: NODE,
                        background: style.bg,
                        boxShadow: isNext
                          ? '0 0 0 4px var(--pk-coral-300), 0 3px 0 var(--pk-line)'
                          : '0 3px 0 var(--pk-line)',
                        transform: `rotate(${rotate}deg)`,
                      }}
                    >
                      <span className="text-[26px] leading-none" aria-hidden="true">
                        {emoji}
                      </span>
                      <span
                        className="absolute right-1.5 top-0.5 text-[11px] font-extrabold text-ink-900/45"
                        aria-hidden="true"
                      >
                        {i + 1}
                      </span>
                      {node.state === 'mastered' && (
                        <span
                          className="absolute -bottom-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full border-2 border-line bg-paper-50"
                          aria-hidden="true"
                        >
                          <Check size={11} strokeWidth={3} />
                        </span>
                      )}
                    </span>

                    <span
                      className="grid w-full justify-items-center gap-1 rounded-jf-sm border-2 border-cream-300 bg-paper-50 px-2 py-1.5"
                      style={{ boxShadow: 'var(--pk-soft)' }}
                    >
                      <span className="text-center text-[11px] font-bold leading-tight text-ink-900">
                        {node.topic}
                      </span>
                      <span className="flex items-center gap-1.5 text-[10px] font-bold text-ink-600">
                        <span
                          className="block h-1.5 w-9 overflow-hidden rounded-full bg-cream-200"
                          aria-hidden="true"
                        >
                          <span
                            className="block h-full rounded-full"
                            style={{
                              width: `${node.mastery}%`,
                              background:
                                node.state === 'mastered'
                                  ? 'var(--pk-lime-700)'
                                  : 'var(--pk-mint-300)',
                            }}
                          />
                        </span>
                        {node.mastery}%
                      </span>
                      {isNext && (
                        <span
                          className="pk-badge"
                          style={{ background: 'var(--pk-coral-300)' }}
                        >
                          Next up
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* legend */}
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {(['mastered', 'practicing', 'learning', 'new'] as NodeState[]).map((state) => (
              <span
                key={state}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-600"
              >
                <span
                  className="inline-block h-3.5 w-3.5 rounded-md border-[1.5px] border-line"
                  style={{ background: stateStyle[state].bg }}
                  aria-hidden="true"
                />
                {stateStyle[state].label}
              </span>
            ))}
          </div>
        </section>

        <Button block variant="neutral" onClick={() => navigate(meta.slug === 'biology' ? '/marks-map' : `/marks-map/${meta.slug}`)}>
          <Map size={18} aria-hidden="true" />
          Open Repeated Topics <ChevronRight size={16} aria-hidden="true" />
        </Button>
        </div>

        <aside className="hidden lg:sticky lg:top-24 lg:block">
          <Card>
            {activeTopic ? (
              <>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="lab">Topic details</p>
                  <span className="text-[12px] font-bold text-ink-600">{meta.name}</span>
                </div>
                <TopicContent
                  topic={activeTopic}
                  topicId={
                    realUser
                      ? (() => {
                          const found = nodes.find((item) => item.topic === activeTopic)
                          return found && 'id' in found ? (found.id as string) : undefined
                        })()
                      : undefined
                  }
                />
              </>
            ) : (
              <div className="grid justify-items-center gap-2 py-8 text-center">
                <Map size={26} aria-hidden="true" />
                <p className="text-sm font-extrabold">Select a topic</p>
                <p className="max-w-[28ch] text-[12px] font-bold text-ink-600">
                  Choose any node on the path to preview objectives, subtopics, and practice links.
                </p>
              </div>
            )}
          </Card>
        </aside>
      </div>

      <BottomSheet
        open={activeTopic !== null}
        onOpenChange={(open) => !open && setActiveTopic(null)}
        title={activeTopic ?? ''}
      >
        {activeTopic && (
          <div className="grid gap-3">
            {(() => {
              const node = nodes.find((item) => item.topic === activeTopic)
              return (
                <div className="flex items-center justify-between">
                  <span
                    className="pk-badge"
                    style={{ background: node ? stateStyle[node.state].bg : 'var(--pk-cream-200)' }}
                  >
                    {node ? stateStyle[node.state].label : 'Topic'}
                  </span>
                  <span className="text-[12px] font-bold text-ink-600">
                    {node?.mastery ?? 0}% mastery · {node?.yieldPct ?? 0}% of marks
                  </span>
                </div>
              )
            })()}
            <div className="h-[56vh] overflow-y-auto pr-0.5">
              <TopicContent
                topic={activeTopic}
                topicId={
                  realUser
                    ? (() => {
                        const found = nodes.find((item) => item.topic === activeTopic)
                        return found && 'id' in found ? (found.id as string) : undefined
                      })()
                    : undefined
                }
              />
            </div>
          </div>
        )}
      </BottomSheet>
    </main>
  )
}
