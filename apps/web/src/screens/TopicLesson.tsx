import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BackLink, Button, Card, ProgressBar, StatTile } from '../components/ui'
import { ErrorState } from '../components/primitives'
import { ArrowLeft, ArrowRight, BookOpen, Trophy } from '../components/icons'
import { api } from '../lib/api'
import { subjectMeta } from '../data/subjects'

export default function TopicLesson({
  topicId,
  onBack,
}: {
  topicId: string
  onBack: () => void
}) {
  const navigate = useNavigate()
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)

  const topicQuery = useQuery({
    queryKey: ['topic', topicId],
    queryFn: () => api.content.topic(topicId),
  })
  const questionsQuery = useQuery({
    queryKey: ['practice', 'topic', topicId, 'lesson'],
    queryFn: () =>
      api.practice.questions({
        subject: topicQuery.data!.subject,
        topicId,
        count: 5,
      }),
    enabled: Boolean(topicQuery.data?.subject),
  })

  const topic = topicQuery.data
  const questions = questionsQuery.data ?? []
  const slides = useMemo(() => {
    if (!topic) return []
    const sections: Array<{ title: string; body: string; kind: string }> = []
    sections.push({
      kind: 'Overview',
      title: topic.title,
      body:
        topic.learningObjectives.length > 0
          ? `By the end of this lesson you should be able to:\n${topic.learningObjectives.map((item) => `• ${item}`).join('\n')}`
          : `Study ${topic.title} for JAMB ${topic.subject}.`,
    })
    for (const subtopic of topic.subtopics.slice(0, 6)) {
      const details = Array.isArray(subtopic.details) && subtopic.details.length > 0
        ? subtopic.details.join('\n')
        : (subtopic.learningObjectives ?? []).join('\n')
      sections.push({
        kind: 'Subtopic',
        title: subtopic.title ?? 'Key idea',
        body: details || 'Review this subtopic with practice questions.',
      })
    }
    sections.push({
      kind: 'Exam focus',
      title: 'How JAMB tests this topic',
      body: `This topic carries about ${Math.round(topic.yieldPct)}% of recent past-question marks across ${topic.totalQuestions} past questions.`,
    })
    if (questions.length > 0) {
      sections.push({
        kind: 'Worked examples',
        title: `${questions.length} past questions with explanations`,
        body: questions
          .slice(0, 3)
          .map(
            (question, i) =>
              `Q${i + 1}: ${question.stem}\nAnswer: ${question.answer}. ${question.options[question.answer] ?? ''}\n${question.explanation ?? ''}`,
          )
          .join('\n\n'),
      })
    }
    sections.push({
      kind: 'Summary',
      title: 'Ready to practise?',
      body: `You covered ${topic.subtopics.length} subtopics in ${topic.title}. Take the quiz or drill to lock it in.`,
    })
    return sections
  }, [questions, topic])

  const meta = topic ? subjectMeta(topic.subject) : undefined

  if (topicQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <BackLink label="Path" onClick={onBack} />
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading lesson…</p>
        </Card>
      </main>
    )
  }

  if (topicQuery.isError || !topic) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <BackLink label="Path" onClick={onBack} />
        <Card>
          <ErrorState
            title="Could not load this lesson"
            description="Check your connection and try again."
            onRetry={() => void topicQuery.refetch()}
          />
        </Card>
      </main>
    )
  }

  const current = slides[index]
  const progress = slides.length > 0 ? ((index + 1) / slides.length) * 100 : 0

  if (finished) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-6 lg:max-w-2xl lg:px-8">
        <section className="relative p-6 text-center" style={{ background: 'var(--pk-lime-300)', borderRadius: 'var(--pk-r-xl)' }}>
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-line bg-paper-50">
            <Trophy size={30} aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-[28px]">Lesson complete!</h1>
          <p className="mt-1 text-sm font-bold text-ink-900/70">{topic.title}</p>
        </section>
        <div className="grid grid-cols-3 gap-3">
          <StatTile label="Subtopics" value={topic.subtopics.length} hint="covered" tone="mint" />
          <StatTile label="Questions" value={questions.length} hint="available" tone="sky" />
          <StatTile label="Yield" value={`${Math.round(topic.yieldPct)}%`} hint="of marks" tone="lime" />
        </div>
        <Button block onClick={() => navigate(`/quiz/${topic.id}`)}>
          <BookOpen size={18} aria-hidden="true" />
          Take the topic quiz
        </Button>
        <Button block variant="neutral" onClick={onBack}>
          Back to path
        </Button>
      </main>
    )
  }

  if (!current) return null

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
      <div className="flex items-center justify-between gap-3">
        <BackLink label="Path" onClick={onBack} />
        <span className="pk-badge" style={{ background: meta?.colorVar ?? 'var(--pk-mint-300)' }}>
          {meta?.name ?? topic.subject} · {index + 1}/{slides.length}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <aside className="hidden lg:grid lg:gap-3">
          <Card style={{ background: meta?.colorVar ?? 'var(--pk-mint-100)' }}>
            <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
              {meta?.name ?? topic.subject}
            </p>
            <h2 className="mt-1 text-[18px] leading-tight">{topic.title}</h2>
            <p className="mt-1 text-[12px] font-bold text-ink-900/75">
              {Math.round(topic.yieldPct)}% of marks · {topic.totalQuestions} questions
            </p>
          </Card>
          <Card>
            <p className="lab">Lesson outline</p>
            <div className="mt-2 grid gap-1.5">
              {slides.map((slide, i) => (
                <button
                  key={`${slide.kind}-${i}`}
                  type="button"
                  className="rounded-jf-sm px-3 py-2 text-left text-[13px] font-bold transition-colors"
                  style={{
                    background: i === index ? 'var(--pk-mint-100)' : 'transparent',
                    color: 'var(--pk-ink-900)',
                  }}
                  aria-current={i === index ? 'step' : undefined}
                  onClick={() => setIndex(i)}
                >
                  {i + 1}. {slide.title}
                </button>
              ))}
            </div>
          </Card>
        </aside>

        <div className="grid gap-4">
          <ProgressBar value={progress} label="Lesson progress" />

          <Card
            style={{
              background: current.kind === 'Exam focus' ? 'var(--pk-butter-300)' : undefined,
            }}
          >
            <p className="lab">{current.kind}</p>
            <h1 className="mt-2 text-[24px] leading-tight">{current.title}</h1>
            <p className="mt-3 whitespace-pre-line text-[15px] font-semibold leading-relaxed">
              {current.body}
            </p>
          </Card>

          <div className="pair">
            <Button
              variant="neutral"
              disabled={index === 0}
              onClick={() => setIndex((value) => value - 1)}
            >
              <ArrowLeft size={18} aria-hidden="true" />
              Back
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                if (index + 1 < slides.length) setIndex((value) => value + 1)
                else setFinished(true)
              }}
            >
              {index + 1 < slides.length ? 'Next' : 'Finish'}
              <ArrowRight size={18} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}
