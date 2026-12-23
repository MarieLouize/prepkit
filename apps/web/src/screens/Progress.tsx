import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  Card,
  DonutGauge,
  PastelHeader,
  ProgressBar,
  StatTile,
  Sticker,
  TrendLine,
  WeeklyStreak,
  XpIcon,
} from '../components/ui'
import { ErrorState } from '../components/primitives'
import { ChevronRight, ListChecks, Medal, Target, Trophy } from '../components/icons'
import { biologyDiagnostic } from '../data/biology-diagnostic'
import { achievements, biologyMarksMap, leaderboard } from '../data/mock'
import { scoreDiagnostic } from '../lib/score'
import { api, type DailyActivityRow } from '../lib/api'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'

function lagosDateKey(date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' })
}

function weekDays(activity?: DailyActivityRow[]) {
  const todayKey = lagosDateKey()
  const [year, month, day] = todayKey.split('-').map(Number)
  const todayUtc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1))
  const todayIndex = (todayUtc.getUTCDay() + 6) % 7
  const mondayMs = todayUtc.getTime() - todayIndex * 86_400_000
  const active = new Set(
    (activity ?? []).filter((row) => row.question_count > 0).map((row) => row.activity_date),
  )
  return {
    days: Array.from({ length: 7 }, (_, index) =>
      active.has(new Date(mondayMs + index * 86_400_000).toISOString().slice(0, 10)),
    ),
    today: todayIndex,
  }
}

export default function Progress() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const answers = useAppStore((state) => state.diagAnswers)
  const localStreak = useAppStore((state) => state.streak)

  const progressQuery = useQuery({
    queryKey: ['progress'],
    queryFn: api.progress.get,
    enabled: realUser,
  })

  const hasResult = Object.keys(answers).length > 0
  const localResult = useMemo(
    () => (hasResult ? scoreDiagnostic(biologyDiagnostic, answers) : null),
    [answers, hasResult],
  )
  const localWeakTopics = useMemo(
    () => [...biologyMarksMap].sort((a, b) => a.mastery - b.mastery).slice(0, 3),
    [],
  )

  const progress = progressQuery.data
  const weakTopics = realUser
    ? (progress?.weakTopics ?? []).slice(0, 3).map((topic) => ({
        topic: topic.title,
        mastery: Math.round(topic.accuracy),
      }))
    : localWeakTopics.map((topic) => ({ topic: topic.topic, mastery: topic.mastery }))

  const readiness = realUser ? Math.round(progress?.readiness.score ?? 0) : 72
  const streak = realUser ? (progress?.profile.streak ?? 0) : localStreak
  const attemptsCount = realUser ? (progress?.attemptsCount ?? 0) : hasResult ? 1 : 0
  const masteredTopics = realUser ? (progress?.masteredTopics ?? 0) : 1480
  const reviewDue = realUser
    ? (progress?.reviewCount ?? 0) + (progress?.srsDueCount ?? 0)
    : 4

  const latestSession = realUser ? progress?.scoreTrend.at(-1) : undefined
  const predicted = realUser
    ? Math.round(latestSession?.predicted ?? latestSession?.score ?? 0)
    : (localResult?.predicted ?? 248)
  const predictedDenom = realUser ? (latestSession?.kind === 'mock' ? '/400' : '/100') : '/100'
  const topPercent = latestSession?.percentile != null
    ? Math.max(1, 100 - latestSession.percentile)
    : null
  const trendPoints =
    realUser && progress
      ? progress.scoreTrend.slice(-7).map((session) =>
          session.kind === 'mock'
            ? (session.predicted ?? session.score ?? 0) / 400
            : (session.predicted ?? session.score ?? 0) / 100,
        )
      : [0.15, 0.32, 0.28, 0.5, 0.48, 0.72, 0.8]

  const week = weekDays(progress?.dailyActivity)
  const myRank = leaderboard.find((row) => row.you)
  const claimable = achievements.filter((a) => a.progress >= a.target && !a.claimed)

  if (realUser && progressQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-6xl lg:pb-10">
        <PastelHeader title="My Progress" subtitle="Am I improving? Am I ready?" tone="coral" />
        <div className="px-5 pt-4 lg:px-8">
          <Card>
            <p className="text-sm font-bold text-ink-600">Loading your progress…</p>
          </Card>
        </div>
      </main>
    )
  }

  if (realUser && progressQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-6xl lg:pb-10">
        <PastelHeader title="My Progress" subtitle="Am I improving? Am I ready?" tone="coral" />
        <div className="px-5 pt-4 lg:px-8">
          <Card>
            <ErrorState
              title="Could not load your progress"
              description="Check your connection and try again."
              onRetry={() => void progressQuery.refetch()}
            />
          </Card>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-6xl lg:pb-10">
      <PastelHeader
        title="My Progress"
        subtitle="Am I improving? Am I ready?"
        tone="coral"
      />

      <div className="flex flex-col gap-5 px-5 pt-4 lg:grid lg:grid-cols-3 lg:items-start lg:gap-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:col-span-2">
          {/* readiness */}
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="lab">Readiness</p>
                <h2 className="mt-1 text-[22px]">
                  {attemptsCount === 0
                    ? 'No data yet'
                    : readiness >= 70
                      ? 'You’re on track'
                      : readiness >= 40
                        ? 'Building momentum'
                        : 'Early days'}
                </h2>
                <p className="mt-1 text-sm font-bold text-ink-600">
                  {attemptsCount === 0
                    ? 'Take the diagnostic to start measuring your readiness.'
                    : 'Consistency is building your score. Keep going.'}
                </p>
              </div>
              <DonutGauge value={readiness} size={104} tone="mint" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="pk-badge" style={{ background: 'var(--pk-lime-300)' }}>
                {attemptsCount} attempts
              </span>
              <span className="pk-badge" style={{ background: 'var(--pk-butter-300)' }}>
                {progress?.attemptedTopics ?? 0} topics touched
              </span>
              <span className="pk-badge" style={{ background: 'var(--pk-sky-300)' }}>
                {streak}-day streak
              </span>
            </div>
            {attemptsCount === 0 && (
              <div className="mt-4">
                <Button block onClick={() => navigate('/practice/diagnostic')}>
                  Take the diagnostic
                </Button>
              </div>
            )}
          </Card>

          {/* predicted score trend */}
          <section
            className="relative overflow-hidden p-5"
            style={{ background: 'var(--pk-coral-300)', borderRadius: 'var(--pk-r-lg)' }}
          >
            <div className="flex items-end justify-between">
              <div>
                <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
                  Predicted score
                </p>
                <div className="num mt-1 text-[44px]">
                  {predicted}
                  <span className="text-[18px] font-bold"> {predictedDenom}</span>
                </div>
              </div>
              <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
                {topPercent !== null ? `Top ${topPercent}%` : 'No sessions yet'}
              </span>
            </div>
            <TrendLine points={trendPoints.length > 1 ? trendPoints : [0, ...trendPoints]} tone="rgb(var(--rgb-butter-300) / 0.65)" height={92} />
            <p className="mt-1 text-[12px] font-bold text-ink-900/70">
              {realUser
                ? latestSession
                  ? 'Climbing from your recent sessions.'
                  : 'Complete a diagnostic or mock to see your trend.'
                : 'Climbing steadily over your last 7 sessions.'}
            </p>
          </section>

          {/* questions mastered + streak */}
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Mastered" value={masteredTopics.toLocaleString()} hint="topics" tone="mint" />
            <StatTile label="This week" value={`${streak}d`} hint="streak" tone="peach" />
          </div>

          {/* weak topics */}
          <Card>
            <div className="flex items-center justify-between">
              <p className="lab">Weak topics</p>
              <Target size={18} className="text-ink-600" aria-hidden="true" />
            </div>
            {weakTopics.length === 0 ? (
              <div className="mt-3 grid gap-3">
                <p className="text-sm font-bold text-ink-600">
                  No weak topics yet. Take the diagnostic so we can find them.
                </p>
                <Button block onClick={() => navigate('/practice/diagnostic')}>
                  Start diagnostic
                </Button>
              </div>
            ) : (
              <>
                <div className="mt-3 grid gap-3">
                  {weakTopics.map((topic) => (
                    <div key={topic.topic} className="grid gap-1">
                      <div className="flex items-center justify-between text-sm font-bold">
                        <span>{topic.topic}</span>
                        <span>{topic.mastery}%</span>
                      </div>
                      <ProgressBar value={topic.mastery} label={`${topic.topic} mastery`} />
                    </div>
                  ))}
                </div>
                <div className="mt-4 grid gap-2">
                  <Button block onClick={() => navigate('/marks-map')}>
                    Open Repeated Topics
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>

        {/* right rail */}
        <div className="flex flex-col gap-5">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <p className="lab">Weekly streak</p>
              <span className="text-[13px] font-extrabold">{streak} days</span>
            </div>
            <WeeklyStreak days={realUser ? week.days : undefined} today={realUser ? week.today : 3} done={3} />
          </Card>

          <Card className="relative">
            <div className="flex items-center justify-between">
              <p className="lab">Review queue</p>
              <ListChecks size={18} className="text-ink-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-[18px] font-extrabold">
              {reviewDue === 0 ? 'Nothing due' : `${reviewDue} ${reviewDue === 1 ? 'card' : 'cards'} due`}
            </p>
            <p className="mt-1 text-sm font-bold text-ink-600">
              {reviewDue === 0 ? 'You are caught up for now.' : 'Clear them before they pile up.'}
            </p>
            <div className="mt-3">
              <Button block variant="neutral" onClick={() => navigate('/review')}>
                {reviewDue === 0 ? 'Open review queue' : 'Review now'}
              </Button>
            </div>
            <Sticker tone="mint" width={78} rotate={8} className="absolute -right-2 -top-3">
              +XP
            </Sticker>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <p className="lab">Leaderboard</p>
              <button type="button" className="lnk" onClick={() => navigate('/leaderboard')}>
                View all
              </button>
            </div>
            {realUser ? (
              <p className="mt-2 text-sm font-bold text-ink-600">
                Compare your weekly XP with candidates across Nigeria.
              </p>
            ) : (
              <div className="mt-2 grid gap-2">
                {leaderboard.slice(0, 3).map((row) => (
                  <div key={row.rank} className="flex items-center gap-2 text-sm">
                    <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-line text-[11px] font-extrabold">
                      {row.rank}
                    </span>
                    <span className="flex-1 truncate font-bold">{row.name}</span>
                    <span className="flex items-center gap-1 font-extrabold">
                      <XpIcon size={14} />
                      {row.xp.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {!realUser && myRank && (
              <p className="mt-3 rounded-full bg-cream-100 px-3 py-1.5 text-center text-[12px] font-extrabold">
                Your rank: #{myRank.rank} · {myRank.xp.toLocaleString()} XP
              </p>
            )}
            <div className="mt-3">
              <Button block variant="neutral" onClick={() => navigate('/leaderboard')}>
                <Trophy size={16} aria-hidden="true" /> Open leaderboard
              </Button>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <p className="lab">Achievements</p>
              <button type="button" className="lnk" onClick={() => navigate('/achievements')}>
                All
              </button>
            </div>
            <p className="mt-2 text-sm font-bold text-ink-600">
              {!realUser && claimable.length > 0
                ? `${claimable.length} reward ready to claim`
                : 'Badges and rewards for your practice milestones.'}
            </p>
            <div className="mt-3">
              <Button block variant="neutral" onClick={() => navigate('/achievements')}>
                <Medal size={16} aria-hidden="true" /> View achievements
              </Button>
            </div>
          </Card>

          <button type="button" className="lnk flex items-center self-start" onClick={() => navigate('/mock/history')}>
            Mock history <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </main>
  )
}
