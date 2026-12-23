import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './primitives'
import { Brain, ChevronRight, ListChecks, PenLine, Target, type LucideIcon } from './icons'
import { lessonForTopic, lessonIdForTopic } from '../data/mock'
import { lessonSubtopicNames } from '../data/lessonBlocks'
import { slugify } from '../lib/slug'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

const overviewHeadings: Record<string, string> = {
  'The big idea': 'What you need to know',
  'What JAMB tests': 'How JAMB tests it',
  'Common trap': 'Common traps',
}

function toneFor(heading: string): string | undefined {
  const lower = heading.toLowerCase()
  if (lower.includes('trap')) return 'var(--pk-butter-300)'
  if (lower.includes('jamb') || lower.includes('test')) return 'var(--pk-sky-300)'
  return undefined
}

function Row({
  title,
  detail,
  tone,
  Icon,
  number,
  onClick,
}: {
  title: string
  detail: string
  tone: string
  Icon?: LucideIcon
  number?: number
  onClick: () => void
}) {
  return (
    <button type="button" className="sc" onClick={onClick}>
      <span className="bd" style={{ background: tone }} aria-hidden="true">
        {Icon ? <Icon size={18} /> : number}
      </span>
      <span className="t">
        <b>{title}</b>
        <span>{detail}</span>
      </span>
      <span className="pc">
        <ChevronRight size={18} aria-hidden="true" />
      </span>
    </button>
  )
}

export default function TopicContent({ topic, topicId }: { topic: string; topicId?: string }) {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const topicQuery = useQuery({
    queryKey: ['topic', topicId],
    queryFn: () => api.content.topic(topicId!),
    enabled: realUser && Boolean(topicId),
  })
  const lesson = lessonForTopic(topic)
  const lessonId = lessonIdForTopic(topic)
  const slug = slugify(topic)
  const perSectionMin = Math.max(1, Math.round(lesson.minutes / Math.max(1, lesson.sections.length)))
  const names = lessonSubtopicNames(topic)

  if (realUser && topicId) {
    if (topicQuery.isLoading) {
      return <p className="p-3 text-sm font-bold text-ink-600">Loading topic…</p>
    }
    if (topicQuery.isError || !topicQuery.data) {
      return <p className="p-3 text-sm font-bold text-coral-700">Could not load this topic.</p>
    }
    const detail = topicQuery.data
    return (
      <div className="grid gap-3">
        {(detail.learningObjectives ?? []).slice(0, 5).map((objective) => (
          <div key={objective} className="rounded-jf-md bg-cream-100 p-4">
            <p className="lab">Objective</p>
            <p className="mt-1 text-sm font-semibold">{objective}</p>
          </div>
        ))}
        {(detail.subtopics ?? []).slice(0, 6).map((subtopic, i) => (
          <div key={`${subtopic.title ?? 'sub'}-${i}`} className="rounded-jf-md p-4" style={{ background: 'var(--pk-mint-100)' }}>
            <p className="lab">{subtopic.title ?? 'Subtopic'}</p>
            <p className="mt-1 text-sm font-semibold">
              {(subtopic.details ?? []).join(' ') ||
                (subtopic.learningObjectives ?? []).join(' ') ||
                'Review this subtopic with practice questions.'}
            </p>
          </div>
        ))}
        <div className="rounded-jf-md p-4" style={{ background: 'var(--pk-butter-300)' }}>
          <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>Exam focus</p>
          <p className="mt-1 text-sm font-bold text-ink-900/80">
            About {Math.round(detail.yieldPct)}% of recent marks · {detail.totalQuestions} past questions.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn h-11 min-w-0 px-3 text-[13px]" onClick={() => navigate(`/lesson/${detail.id}`)}>
            Lesson
          </button>
          <button type="button" className="btn pk h-11 min-w-0 px-3 text-[13px]" onClick={() => navigate(`/quiz/${detail.id}`)}>
            Quiz
          </button>
          <button type="button" className="btn pk h-11 min-w-0 px-3 text-[13px]" onClick={() => navigate(`/flashcards/${detail.id}`)}>
            Flashcards
          </button>
          <button type="button" className="btn pk h-11 min-w-0 px-3 text-[13px]" onClick={() => navigate(`/drill/${detail.id}`)}>
            Drill
          </button>
        </div>
      </div>
    )
  }

  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="lessons">Lessons</TabsTrigger>
        <TabsTrigger value="practice">Practice</TabsTrigger>
      </TabsList>

      {/* Overview */}
      <TabsContent value="overview">
        <div className="grid gap-3">
          {lesson.sections.map((section) => {
            const tone = toneFor(section.heading)
            return (
              <div
                key={section.heading}
                className="rounded-jf-md p-4"
                style={{ background: tone ?? 'var(--pk-cream-100)' }}
              >
                <p className="lab" style={tone ? { color: 'var(--pk-ink-900)' } : undefined}>
                  {overviewHeadings[section.heading] ?? section.heading}
                </p>
                <p className="mt-1 text-sm font-semibold">{section.body}</p>
              </div>
            )
          })}

          <div
            className="rounded-jf-md p-4"
            style={{ background: 'var(--pk-mint-100)' }}
          >
            <p className="lab">Quick checkpoint</p>
            <p className="mt-1 text-sm font-bold text-ink-600">
              {lesson.checkpoints.length} quick questions to prove you got it. Misses go to your
              review queue.
            </p>
            <div className="mt-3">
              <button
                type="button"
                className="btn w"
                onClick={() => navigate(`/lesson/${lessonId}/checkpoint`)}
              >
                <ListChecks size={18} aria-hidden="true" />
                Take checkpoint
              </button>
            </div>
          </div>
        </div>
      </TabsContent>

      {/* Lessons */}
      <TabsContent value="lessons">
        <div className="grid gap-2">
          {lesson.sections.map((section, i) => (
            <Row
              key={section.heading}
              title={names[i] ?? section.heading}
              detail={`Lesson ${i + 1} · ~${perSectionMin} min`}
              tone={toneFor(section.heading) ?? 'var(--pk-mint-300)'}
              number={i + 1}
              onClick={() => navigate(`/lesson/${lessonId}?part=${i}`)}
            />
          ))}
        </div>
      </TabsContent>

      {/* Practice */}
      <TabsContent value="practice">
        <div className="grid gap-2">
          <Row
            title="Flashcards"
            detail="Flip cards for quick recall"
            tone="var(--pk-lilac-300)"
            Icon={Brain}
            onClick={() => navigate(`/flashcards/${slug}`)}
          />
          <Row
            title="Quiz"
            detail="8-question topic quiz with a score"
            tone="var(--pk-coral-300)"
            Icon={Target}
            onClick={() => navigate(`/quiz/${slug}`)}
          />
          <Row
            title="Past question bank"
            detail="5 past questions with instant feedback"
            tone="var(--pk-mint-300)"
            Icon={PenLine}
            onClick={() => navigate(`/drill/${slug}`)}
          />
        </div>
      </TabsContent>
    </Tabs>
  )
}
