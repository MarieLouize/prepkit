import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, PastelHeader } from '../components/ui'
import { BottomSheet, ErrorState, SegmentedControl, toast } from '../components/primitives'
import { ChevronRight } from '../components/icons'
import { mockHighscores, quizHighscores } from '../data/highscores'
import { pastPapers } from '../data/pastPapers'
import { subjectMastery, subjectMeta, subjectsForCodes, topicEmoji } from '../data/subjects'
import { isAuthored, syllabusFor } from '../data/syllabus'
import { slugify } from '../lib/slug'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

type PickerMode = 'quiz' | 'flashcards' | 'drill'

export default function PracticeHub() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [picker, setPicker] = useState<{ mode: PickerMode; subjectCode: string } | null>(null)
  const [pickerSubject, setPickerSubject] = useState('BIO')
  const [pickerCount, setPickerCount] = useState('10')
  const [showHighscores, setShowHighscores] = useState(false)

  const activeSubjects = subjectsForCodes(profile.subjects)
  const pickerMeta = picker ? subjectMeta(pickerSubject) : undefined
  const topicsQuery = useQuery({
    queryKey: ['topics', pickerSubject],
    queryFn: () => api.content.topics(pickerSubject),
    enabled: realUser && picker !== null,
  })
  const pickerTopics = realUser
    ? (topicsQuery.data ?? []).map((topic) => ({
        id: topic.id,
        topic: topic.title,
        yieldPct: topic.yieldPct,
        questions: topic.totalQuestions,
      }))
    : pickerMeta
      ? syllabusFor(pickerMeta.code)
      : []
  const topScore = mockHighscores[0]

  function startFullMock(code: string) {
    if (!realUser && !isAuthored(code)) {
      toast(`${subjectMeta(code)?.name ?? 'This subject'} mocks are coming soon`)
      return
    }
    navigate('/mock')
  }

  function openPicker(mode: PickerMode, subjectCode: string) {
    setPicker({ mode, subjectCode })
    setPickerSubject(subjectCode)
    setPickerCount(mode === 'drill' ? '5' : '10')
  }

  function chooseTopic(topic: { id?: string; topic: string }) {
    if (!picker) return
    const slug = realUser && topic.id ? topic.id : slugify(topic.topic)
    const target =
      picker.mode === 'quiz'
        ? `/quiz/${slug}?count=${pickerCount}`
        : picker.mode === 'flashcards'
          ? `/flashcards/${slug}?count=${pickerCount}`
          : `/drill/${slug}?count=${pickerCount}`
    setPicker(null)
    navigate(target)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-5xl lg:pb-10">
      <PastelHeader
        title="Practice"
        subtitle="Mocks, past papers, flashcards & drills"
        tone="sky"
      />

      <div className="flex flex-col gap-5 px-5 pt-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:px-8">
        {/* Mocks & quizzes */}
        <section className="lg:col-span-2">
          <div className="mb-2 flex items-end justify-between gap-3">
            <h2 className="text-[22px]">Mocks & quizzes</h2>
            <div className="flex items-center gap-3">
              <button type="button" className="lnk" onClick={() => setShowHighscores(true)}>
                Highscores
              </button>
              <button type="button" className="lnk" onClick={() => navigate('/mock')}>
                Mock hub
              </button>
            </div>
          </div>
          <Card>
            <div className="flex items-start gap-3">
              <span
                className="grid h-11 w-11 flex-none place-items-center rounded-jf-md border-2 border-line text-[20px]"
                style={{ background: 'var(--pk-sky-300)' }}
                aria-hidden="true"
              >
                🎯
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-extrabold">Simulated exams</p>
                <p className="text-[12px] font-bold text-ink-600">
                  A mix of predicted and past questions — for a full subject or one topic.
                  Highscores are kept.
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-2">
              {activeSubjects.map((subject) => {
                const authored = realUser || isAuthored(subject.code)
                return (
                  <div
                    key={subject.code}
                    className="rounded-jf-md border-2 border-cream-300 bg-paper-50 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-line text-[17px]"
                        style={{ background: subject.colorVar }}
                        aria-hidden="true"
                      >
                        {subject.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <b className="block truncate text-[14px]">{subject.name}</b>
                        <span className="text-[11px] font-bold text-ink-600">
                          {authored ? `${subjectMastery(subject.code)}% mastery` : 'Coming soon'}
                        </span>
                      </div>
                      {authored ? (
                        <span
                          className="pk-badge flex-none"
                          style={{ background: 'var(--pk-lime-300)' }}
                        >
                          Ready
                        </span>
                      ) : (
                        <span
                          className="pk-badge flex-none"
                          style={{ background: 'var(--pk-butter-300)' }}
                        >
                          Soon
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        className="chip w-full"
                        style={{ height: 36, fontSize: 12 }}
                        onClick={() => startFullMock(subject.code)}
                      >
                        Full mock
                      </button>
                      <button
                        type="button"
                        className="chip w-full"
                        style={{ height: 36, fontSize: 12 }}
                        onClick={() => openPicker('quiz', subject.code)}
                      >
                        Topic quiz
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              className="mt-3 flex w-full items-center gap-3 rounded-jf-md border-2 border-cream-300 bg-cream-100 p-3 text-left"
              onClick={() => setShowHighscores(true)}
            >
              <span
                className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-line text-[16px]"
                style={{ background: 'var(--pk-butter-300)' }}
                aria-hidden="true"
              >
                🏆
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-[13px]">Highscores</b>
                <span className="block truncate text-[11px] font-bold text-ink-600">
                  Top: {topScore?.name} · {topScore?.score}
                </span>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </Card>
        </section>

        {/* Paper Rush */}
        <Card style={{ background: 'var(--pk-lilac-300)' }}>
          <div className="flex items-start gap-3">
            <span
              className="grid h-11 w-11 flex-none place-items-center rounded-jf-md border-2 border-line bg-paper-50 text-[20px]"
              aria-hidden="true"
            >
              ⏳
            </span>
            <div>
              <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
                Past question runs
              </p>
              <h2 className="mt-0.5 text-[20px] leading-tight">Paper Rush</h2>
              <p className="mt-1 text-[12px] font-bold text-ink-900/75">
                Try real past exams by year and get an instant score.
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {pastPapers.slice(0, 4).map((paper) => (
              <button
                key={paper.year}
                type="button"
                className="chip"
                style={{ background: 'var(--pk-paper-50)', height: 36 }}
                onClick={() => navigate(`/papers/${profile.subjects[0] ?? 'ENG'}/${paper.year}`)}
              >
                {paper.year}
              </button>
            ))}
            <button type="button" className="lnk" onClick={() => navigate('/papers')}>
              All years →
            </button>
          </div>
        </Card>

        {/* Flashcards */}
        <Card>
          <div className="flex items-start gap-3">
            <span
              className="grid h-11 w-11 flex-none place-items-center rounded-jf-md border-2 border-line text-[20px]"
              style={{ background: 'var(--pk-mint-300)' }}
              aria-hidden="true"
            >
              🃏
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[18px]">Flashcards</h2>
                <span
                  className="pk-badge flex-none"
                  style={{ background: 'var(--pk-lime-300)' }}
                >
                  All topics
                </span>
              </div>
              <p className="mt-0.5 text-[12px] font-bold text-ink-600">
                Flip through key facts by topic and rate how well you know them.
              </p>
            </div>
          </div>
          <div className="mt-3">
            <Button block variant="neutral" onClick={() => openPicker('flashcards', 'BIO')}>
              Choose a topic
            </Button>
          </div>
        </Card>

        {/* Quick drill + Review */}
        <div className="grid gap-2 sm:grid-cols-2 lg:col-span-2">
          <button
            type="button"
            className="out flex items-center gap-3 text-left"
            onClick={() => openPicker('drill', 'BIO')}
          >
            <span
              className="grid h-11 w-11 flex-none place-items-center rounded-xl border-2 border-line text-[18px]"
              style={{ background: 'var(--pk-butter-300)' }}
              aria-hidden="true"
            >
              ⚡
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[15px]">Quick drill</b>
              <span className="text-[12px] font-bold text-ink-600">
                5 questions on one topic
              </span>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="out flex items-center gap-3 text-left"
            onClick={() => navigate('/review')}
          >
            <span
              className="grid h-11 w-11 flex-none place-items-center rounded-xl border-2 border-line text-[18px]"
              style={{ background: 'var(--pk-mint-300)' }}
              aria-hidden="true"
            >
              🔁
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[15px]">Review queue</b>
              <span className="text-[12px] font-bold text-ink-600">4 cards due</span>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Topic picker */}
      <BottomSheet
        open={picker !== null}
        onOpenChange={(open) => !open && setPicker(null)}
        title={
          picker
            ? picker.mode === 'quiz'
              ? 'Topic quiz'
              : picker.mode === 'flashcards'
                ? 'Flashcards'
                : 'Quick drill'
            : 'Choose a topic'
        }
      >
        {picker && (
          <div className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              {activeSubjects.map((subject) => (
                <button
                  key={subject.code}
                  type="button"
                  className="chip"
                  aria-pressed={pickerSubject === subject.code}
                  onClick={() => setPickerSubject(subject.code)}
                >
                  {subject.emoji} {subject.name}
                </button>
              ))}
            </div>
            <div>
              <p className="lab">Questions</p>
              <div className="mt-2">
                <SegmentedControl
                  label="Number of questions"
                  value={pickerCount}
                  onChange={setPickerCount}
                  options={[
                    { value: '5', label: '5' },
                    { value: '10', label: '10' },
                    { value: '20', label: '20' },
                    { value: '50', label: '50' },
                  ]}
                />
              </div>
            </div>
            <div className="grid gap-2">
              {realUser && topicsQuery.isLoading && (
                <p className="text-sm font-bold text-ink-600">Loading topics…</p>
              )}
              {realUser && topicsQuery.isError && (
                <ErrorState
                  title="Could not load topics"
                  description="Check your connection and try again."
                  onRetry={() => void topicsQuery.refetch()}
                />
              )}
              {!(realUser && (topicsQuery.isLoading || topicsQuery.isError)) && pickerTopics.length === 0 && (
                <p className="text-sm font-bold text-ink-600">
                  No topics available for this subject yet.
                </p>
              )}
              {pickerTopics.map((topic) => (
                <button
                  key={'id' in topic && topic.id ? topic.id : topic.topic}
                  type="button"
                  className="sc"
                  onClick={() => chooseTopic(topic)}
                >
                  <span
                    className="bd"
                    style={{
                      background: pickerMeta?.colorVar ?? 'var(--pk-cream-200)',
                      fontSize: 18,
                    }}
                    aria-hidden="true"
                  >
                    {topicEmoji(topic.topic)}
                  </span>
                  <span className="t">
                    <b>{topic.topic}</b>
                    <span>
                      {picker.mode === 'flashcards'
                        ? `${pickerCount}-card deck`
                        : picker.mode === 'quiz'
                          ? `${pickerCount}-question quiz`
                          : `${pickerCount}-question drill`}
                    </span>
                  </span>
                  <span className="pc">
                    <ChevronRight size={18} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Highscores */}
      <BottomSheet
        open={showHighscores}
        onOpenChange={setShowHighscores}
        title="Highscores"
      >
        <div className="grid gap-4">
          {[
            { title: 'Mocks', rows: mockHighscores },
            { title: 'Topic quizzes', rows: quizHighscores },
          ].map((group) => (
            <section key={group.title}>
              <p className="lab mb-2">{group.title}</p>
              <div className="grid gap-2">
                {group.rows.map((row, i) => (
                  <div key={`${group.title}-${row.name}`} className={`lb ${row.you ? 'me' : ''}`}>
                    <div
                      className="rk"
                      style={{
                        background:
                          i === 0
                            ? 'var(--pk-butter-300)'
                            : i === 1
                              ? 'var(--pk-peach-300)'
                              : i === 2
                                ? 'var(--pk-coral-300)'
                                : 'var(--pk-cream-200)',
                      }}
                    >
                      {i + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <b className="block text-[14px]">
                        {row.name}
                        {row.you ? ' (you)' : ''}
                      </b>
                      <span className="text-[11px] font-bold text-ink-600">{row.detail}</span>
                    </div>
                    <span className="text-[16px] font-extrabold tabular-nums">{row.score}</span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </BottomSheet>
    </main>
  )
}
