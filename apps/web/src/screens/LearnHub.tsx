import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, PastelHeader, ProgressBar, Sticker } from '../components/ui'
import { ErrorState } from '../components/primitives'
import { ChevronRight, Map } from '../components/icons'
import { biologyMarksMap } from '../data/mock'
import { subjectMastery, subjectsForCodes, topicEmoji } from '../data/subjects'
import { slugify } from '../lib/slug'
import { useAuthStore } from '../state/authStore'
import { api } from '../lib/api'

export default function LearnHub() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const activeSubjects = subjectsForCodes(profile.subjects)
  const primaryCode = profile.subjects.find((code) => code !== 'ENG') ?? 'BIO'
  const topicsQuery = useQuery({
    queryKey: ['topics', 'all'],
    queryFn: () => api.content.topics(),
    enabled: realUser,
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
        subject: topic.subject,
        topic: topic.title,
        yieldPct: topic.yieldPct,
        mastery: Math.round(
          (progressQuery.data?.weakTopics ?? []).find((item) => item.topicId === topic.id)
            ?.accuracy ?? 0,
        ),
      })),
    [progressQuery.data?.weakTopics, topicsQuery.data],
  )
  const primaryTopics = realUser
    ? realTopics.filter((topic) => topic.subject === primaryCode)
    : [...biologyMarksMap]
  const priority = [...primaryTopics]
    .sort((a, b) => b.yieldPct * (100 - b.mastery) - a.yieldPct * (100 - a.mastery))
    .slice(0, 3)
  const continueTopic =
    primaryTopics.find((topic) => topic.topic === 'Cell biology') ?? primaryTopics[0]

  const topicSlug = (topic: { id?: string; topic: string }) =>
    realUser && topic.id ? topic.id : slugify(topic.topic)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-6xl lg:pb-10">
      <PastelHeader
        title="Learn"
        subtitle={`${activeSubjects.length} active subject${activeSubjects.length === 1 ? '' : 's'} · ordered by marks and gaps`}
        tone="mint"
      />

      <div className="flex flex-col gap-5 px-5 pt-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:px-8">
        {realUser && topicsQuery.isError && (
          <Card className="lg:col-span-2">
            <ErrorState
              title="Could not load your learning topics"
              description="Check your connection and try again."
              onRetry={() => void topicsQuery.refetch()}
            />
          </Card>
        )}
        {/* 1. Continue — first after the hero */}
        <Card className="relative lg:col-span-2">
          <div className="flex items-center justify-between">
            <span className="lab">Continue</span>
            <span className="pk-badge" style={{ background: 'var(--pk-sub-bio)' }}>
              Biology
            </span>
          </div>
          <h2 className="mt-2 text-[22px]">{continueTopic?.topic ?? 'Cell biology'}</h2>
          <p className="mt-1 text-sm font-bold text-ink-600">
            {continueTopic?.mastery ?? 0}% mastery · {continueTopic?.yieldPct ?? 0}% of marks
          </p>
          <div className="my-3">
            <ProgressBar value={continueTopic?.mastery ?? 0} label="Continue mastery" />
          </div>
          <Button block onClick={() => navigate('/learn/biology')}>
            Resume learning
          </Button>
          <Sticker tone="lime" width={78} rotate={8} className="absolute -right-2 -top-3">
            {continueTopic?.mastery ?? 0}%
          </Sticker>
        </Card>

        {/* 2. Your subjects */}
        <section>
          <div className="mb-2 flex items-end justify-between">
            <h2 className="text-[22px]">Your subjects</h2>
            <span className="lab">{activeSubjects.length} chosen</span>
          </div>
          <div className="grid gap-2">
            {activeSubjects.map((subject) => {
              const mastery = subjectMastery(subject.code)
              const subjectTopicCount = realUser
                ? realTopics.filter((topic) => topic.subject === subject.code).length
                : subject.code === 'BIO'
                  ? biologyMarksMap.length
                  : 0
              const authored = realUser || subject.slug === 'biology'
              return (
                <button
                  key={subject.code}
                  type="button"
                  className="sc"
                  onClick={() => navigate(`/learn/${subject.slug}`)}
                >
                  <span
                    className="bd"
                    style={{ background: subject.colorVar, fontSize: 20 }}
                    aria-hidden="true"
                  >
                    {subject.emoji}
                  </span>
                  <span className="t">
                    <b>{subject.name}</b>
                    <span>
                      {authored
                        ? realUser
                          ? `${subjectTopicCount} topics available`
                          : `${mastery}% mastery · ${biologyMarksMap.length} topics`
                        : 'Path being authored · start with Biology'}
                    </span>
                    {authored && !realUser && (
                      <div className="bar" aria-hidden="true">
                        <i style={{ width: `${mastery}%` }} />
                      </div>
                    )}
                  </span>
                  <span className="pc">
                    <ChevronRight size={18} aria-hidden="true" />
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Today's focus */}
        <section className="grid gap-2">
          <div className="flex items-end justify-between">
            <h2 className="text-[22px]">Today’s focus</h2>
            <span className="lab">3 nodes</span>
          </div>
          {priority.map((topic) => (
            <button
              key={topic.topic}
              type="button"
              className="sc"
              onClick={() => navigate(`/learn/biology?topic=${topicSlug(topic)}`)}
            >
              <span
                className="bd"
                style={{ background: 'var(--pk-cream-200)', fontSize: 20 }}
                aria-hidden="true"
              >
                {topicEmoji(topic.topic)}
              </span>
              <span className="t">
                <b>{topic.topic}</b>
                <span>
                  {topic.yieldPct}% of marks · {topic.mastery}% mastery
                </span>
              </span>
              <span className="pc">
                <ChevronRight size={18} aria-hidden="true" />
              </span>
            </button>
          ))}
        </section>

        {/* How the ordering works */}
        <Card className="lg:col-span-2">
          <p className="lab">How this works</p>
          <p className="mt-1 text-sm font-bold text-ink-600">
            Your subjects and topics are ranked by how often JAMB asks them and how much room you
            have to improve. Clear the topics that repeat most, first.
          </p>
          <div className="mt-3">
            <Button block variant="neutral" onClick={() => navigate('/marks-map')}>
              <Map size={18} aria-hidden="true" />
              See repeated topics
            </Button>
          </div>
        </Card>
      </div>
    </main>
  )
}
