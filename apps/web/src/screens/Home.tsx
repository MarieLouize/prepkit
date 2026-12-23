import { useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  Card,
  ProgressBar,
  StatTile,
  Sticker,
  TrendLine,
  WeeklyStreak,
} from '../components/ui'
import { EmptyState, ErrorState, SkeletonCard } from '../components/primitives'
import {
  AlertTriangle,
  BookOpen,
  Brain,
  ClipboardList,
  ChevronRight,
  Clock,
  Flame,
  Map as MapIcon,
  Swords,
  Target,
} from '../components/icons'
import { subjectMeta, subjectsForCodes } from '../data/subjects'
import { api, type DailyActivityRow, type WeakTopic } from '../lib/api'
import { useAuthStore } from '../state/authStore'
import { useAppStore } from '../state/appStore'

interface HomeProps {
  xp: number
  streak: number
  onStartChallenge: () => void
  onOpenMarksMap: () => void
  onOpenSquad: () => void
  onOpenSimulator: () => void
  onOpenProgress: () => void
  onOpenSubject: (code: string) => void
}

function lagosDateKey(date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' })
}

function weekActivity(activity?: DailyActivityRow[]) {
  const todayKey = lagosDateKey()
  const [year, month, day] = todayKey.split('-').map(Number)
  const todayUtc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1))
  const todayIndex = (todayUtc.getUTCDay() + 6) % 7
  const mondayMs = todayUtc.getTime() - todayIndex * 86_400_000
  const activeDates = new Set(
    (activity ?? []).filter((row) => row.question_count > 0).map((row) => row.activity_date),
  )
  const days = Array.from({ length: 7 }, (_, index) => {
    const key = new Date(mondayMs + index * 86_400_000).toISOString().slice(0, 10)
    return activeDates.has(key)
  })
  return {
    days,
    today: todayIndex,
    activeToday: days[todayIndex] ?? false,
    activeThisWeek: days.filter(Boolean).length,
  }
}

function recentTrend(activity?: DailyActivityRow[]) {
  const todayKey = lagosDateKey()
  const [year, month, day] = todayKey.split('-').map(Number)
  const todayMs = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1)
  const counts = new Map((activity ?? []).map((row) => [row.activity_date, row.question_count]))
  const values = Array.from({ length: 7 }, (_, index) => {
    const key = new Date(todayMs - (6 - index) * 86_400_000).toISOString().slice(0, 10)
    return counts.get(key) ?? 0
  })
  const max = Math.max(1, ...values)
  return values.map((value) => value / max)
}

function SectionError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div className="grid justify-items-center gap-2 px-3 py-6 text-center">
      <AlertTriangle size={22} className="text-coral-700" aria-hidden="true" />
      <p className="text-sm font-extrabold">{title}</p>
      <Button
        variant="neutral"
        className="h-10 min-w-0 px-4 text-[13px]"
        onClick={onRetry}
      >
        Try again
      </Button>
    </div>
  )
}

function CompactEmpty({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: ReactNode
  title: string
  description: string
  actionLabel: string
  onAction: () => void
}) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      action={
        <Button className="h-10 min-w-0 px-4 text-[13px]" onClick={onAction}>
          {actionLabel}
        </Button>
      }
    />
  )
}

function WeakTopicCard({
  topic,
  onOpenSubject,
}: {
  topic: WeakTopic
  onOpenSubject: (code: string) => void
}) {
  const meta = subjectMeta(topic.subject)
  const accuracy = Math.round(topic.accuracy)
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="lab">Continue learning</p>
          <h3 className="mt-1 text-[18px]">{topic.title}</h3>
          <p className="text-sm font-bold text-ink-600">
            {meta?.name ?? topic.subject} · {accuracy}% accuracy · {topic.attempts}{' '}
            {topic.attempts === 1 ? 'attempt' : 'attempts'}
          </p>
        </div>
        <span className="text-[22px] font-extrabold text-ink-900">{accuracy}%</span>
      </div>
      <div className="my-3">
        <ProgressBar value={accuracy} label={`${topic.title} accuracy`} />
      </div>
      <p className="text-[12px] font-bold text-ink-600">
        Appears in {Math.round(topic.yieldPct)}% of recent questions.
      </p>
      <Button block className="mt-3" onClick={() => onOpenSubject(topic.subject)}>
        Practise {meta?.name ?? 'this subject'}
      </Button>
    </Card>
  )
}

export default function Home({
  xp,
  streak,
  onStartChallenge,
  onOpenMarksMap,
  onOpenSquad,
  onOpenSimulator,
  onOpenProgress,
  onOpenSubject,
}: HomeProps) {
  const navigate = useNavigate()
  const localProfile = useAuthStore((state) => state.profile)
  const syncStats = useAppStore((state) => state.syncStats)

  const meQuery = useQuery({ queryKey: ['me'], queryFn: api.me.get })
  const progressQuery = useQuery({ queryKey: ['progress'], queryFn: api.progress.get })
  const me = meQuery.data
  const progress = progressQuery.data
  const returning = Boolean(progress && progress.attemptsCount > 0)
  const dailyQuery = useQuery({
    queryKey: ['daily'],
    queryFn: api.daily.get,
    enabled: returning,
  })
  const squadsQuery = useQuery({ queryKey: ['squads'], queryFn: api.squads.list })

  useEffect(() => {
    if (!me) return
    syncStats({ xp: me.xp, gems: me.gems, streak: me.streak })
  }, [me?.xp, me?.gems, me?.streak, me, syncStats])

  const displayName = me?.name || localProfile.name || 'Scholar'
  const firstName = displayName.split(' ')[0] || 'Scholar'
  const examYear = me?.examYear ?? (Number(localProfile.examYear) || 2027)
  const targetScore = me?.targetScore ?? (Number(localProfile.targetScore) || 280)
  const subjectCodes = me?.subjects?.length ? me.subjects : localProfile.subjects
  const subjectItems = subjectsForCodes(subjectCodes).map((meta) => ({
    code: meta.code,
    name: meta.name,
    initial: meta.initial,
    emoji: meta.emoji,
    color: meta.colorVar,
  }))
  const dailyGoalQuestions =
    me?.dailyGoalQuestions ?? (Number(localProfile.dailyGoal.split(' ')[0]) || 20)
  const totalXp = me?.xp ?? xp
  const currentStreak = me?.streak ?? streak

  const examDate = new Date(`${examYear}-04-15T00:00:00`)
  const daysToExam = Math.max(
    0,
    Math.ceil((examDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
  )

  const todayKey = lagosDateKey()
  const todayRow = progress?.dailyActivity.find((row) => row.activity_date === todayKey)
  const todayQuestions = todayRow?.question_count ?? 0
  const week = weekActivity(progress?.dailyActivity)
  const trend = recentTrend(progress?.dailyActivity)
  const daily = dailyQuery.data

  function renderHero() {
    if (progressQuery.isLoading) {
      return <SkeletonCard />
    }
    if (progressQuery.isError) {
      return (
        <Card>
          <SectionError
            title="Your plan could not load"
            onRetry={() => {
              void progressQuery.refetch()
            }}
          />
        </Card>
      )
    }
    if (!returning) {
      return (
        <section
          className="relative grid grid-cols-[1.3fr_.7fr] items-center gap-3 overflow-hidden p-5"
          style={{ background: 'var(--pk-sky-300)', borderRadius: 'var(--pk-r-xl)' }}
        >
          <div>
            <span
              className="pk-badge"
              style={{ background: 'var(--pk-ink-900)', color: 'var(--pk-paper-50)', border: 0 }}
            >
              First step
            </span>
            <h2 className="mt-3 text-[24px] leading-[1.1]">Find your starting point</h2>
            <p className="mt-1 text-sm font-bold text-ink-900/70">
              Take the 8-minute Biology diagnostic so we can map your weak topics and build your
              daily plan.
            </p>
            <Button
              variant="secondary"
              className="mt-4 h-11 min-w-0 px-5 text-[14px]"
              onClick={onStartChallenge}
            >
              Start diagnostic
              <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-900 text-[10px] text-paper-50">
                ▶
              </span>
            </Button>
          </div>
          <div
            className="hidden h-[120px] place-items-center sm:grid"
            style={{
              background: 'var(--pk-paper-50)',
              border: '2px solid var(--pk-line)',
              borderRadius: '50% 50% 20px 20px',
            }}
            aria-hidden="true"
          >
            <Brain size={56} className="text-ink-900" strokeWidth={1.6} />
          </div>
        </section>
      )
    }
    if (dailyQuery.isLoading) {
      return <SkeletonCard />
    }
    if (dailyQuery.isError) {
      return (
        <Card>
          <SectionError
            title="Today’s challenge could not load"
            onRetry={() => {
              void dailyQuery.refetch()
            }}
          />
        </Card>
      )
    }
    if (!daily || daily.questions.length === 0) {
      return (
        <Card>
          <CompactEmpty
            icon={<Brain size={28} aria-hidden="true" />}
            title="No challenge ready today"
            description="Head to Practice to keep your momentum going."
            actionLabel="Open practice"
            onAction={() => navigate('/practice')}
          />
        </Card>
      )
    }
    if (daily.completed) {
      return (
        <section
          className="relative p-5"
          style={{ background: 'var(--pk-lime-300)', borderRadius: 'var(--pk-r-xl)' }}
        >
          <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
            Completed
          </span>
          <h2 className="mt-3 text-[24px] leading-[1.1]">Daily challenge done</h2>
          <p className="mt-1 text-sm font-bold text-ink-900/70">
            {daily.score === null
              ? 'Nice work. Come back tomorrow for a fresh set.'
              : `You scored ${Math.round(daily.score)}%. Come back tomorrow for a fresh set.`}
          </p>
          <Button
            variant="secondary"
            className="mt-4 h-11 min-w-0 px-5 text-[14px]"
            onClick={onOpenMarksMap}
          >
            Review repeated topics
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </section>
      )
    }
    return (
      <section
        className="relative grid grid-cols-[1.3fr_.7fr] items-center gap-3 overflow-hidden p-5"
        style={{ background: 'var(--pk-sky-300)', borderRadius: 'var(--pk-r-xl)' }}
      >
        <div>
          <span
            className="pk-badge"
            style={{ background: 'var(--pk-ink-900)', color: 'var(--pk-paper-50)', border: 0 }}
          >
            ★ Daily challenge
          </span>
          <h2 className="mt-3 text-[24px] leading-[1.1]">
            {daily.questions.length} quick questions today
          </h2>
          <p className="mt-1 text-sm font-bold text-ink-900/70">
            Resets at midnight. Keep your streak alive.
          </p>
          <Button
            variant="secondary"
            className="mt-4 h-11 min-w-0 px-5 text-[14px]"
            onClick={() => navigate('/daily')}
          >
            Start challenge
            <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-900 text-[10px] text-paper-50">
              ▶
            </span>
          </Button>
        </div>
        <div
          className="hidden h-[120px] place-items-center sm:grid"
          style={{
            background: 'var(--pk-paper-50)',
            border: '2px solid var(--pk-line)',
            borderRadius: '50% 50% 20px 20px',
          }}
          aria-hidden="true"
        >
          <Brain size={56} className="text-ink-900" strokeWidth={1.6} />
        </div>
      </section>
    )
  }

  function renderFocus() {
    if (progressQuery.isLoading) return <SkeletonCard />
    if (progressQuery.isError) {
      return (
        <Card>
          <SectionError
            title="Your focus topic could not load"
            onRetry={() => {
              void progressQuery.refetch()
            }}
          />
        </Card>
      )
    }
    const weak = progress?.weakTopics[0]
    if (!weak) {
      return (
        <Card>
          <CompactEmpty
            icon={<Target size={28} aria-hidden="true" />}
            title={returning ? 'You’re all caught up' : 'No focus topic yet'}
            description={
              returning
                ? 'No weak topics stand out right now. Keep practising to stay sharp.'
                : 'Take the diagnostic to find the topics costing you the most marks.'
            }
            actionLabel={returning ? 'Open repeated topics' : 'Start diagnostic'}
            onAction={returning ? onOpenMarksMap : onStartChallenge}
          />
        </Card>
      )
    }
    return <WeakTopicCard topic={weak} onOpenSubject={onOpenSubject} />
  }

  function renderSubjects() {
    if (meQuery.isLoading) return <SkeletonCard />
    if (subjectItems.length === 0) {
      return (
        <Card>
          <CompactEmpty
            icon={<BookOpen size={28} aria-hidden="true" />}
            title="No subjects yet"
            description="Pick your JAMB combination so we can personalise your plan."
            actionLabel="Choose subjects"
            onAction={() => navigate('/settings/study')}
          />
        </Card>
      )
    }
    return (
      <div className="grid grid-cols-2 gap-2">
        {subjectItems.map((item) => (
          <button
            key={item.code}
            type="button"
            className="group flex items-center gap-2.5 rounded-jf-md px-3 py-2.5 text-left text-ink-900 transition-transform active:scale-[0.98]"
            style={{ background: item.color, boxShadow: 'var(--pk-soft)' }}
            onClick={() => onOpenSubject(item.code)}
          >
            <span
              className="grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-line bg-paper-50 text-[16px]"
              aria-hidden="true"
            >
              {item.emoji}
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold">
              {item.name}
            </span>
            <ChevronRight
              size={15}
              className="flex-none opacity-60 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    )
  }

  function renderStats() {
    if (progressQuery.isLoading) return <SkeletonCard />
    if (progressQuery.isError) {
      return (
        <Card>
          <SectionError
            title="Your stats could not load"
            onRetry={() => {
              void progressQuery.refetch()
            }}
          />
        </Card>
      )
    }
    if (!progress || progress.attemptsCount === 0) {
      return (
        <Card>
          <CompactEmpty
            icon={<Target size={28} aria-hidden="true" />}
            title="No study stats yet"
            description="Your daily questions, goal progress and XP will show up after your first session."
            actionLabel="Take the diagnostic"
            onAction={onStartChallenge}
          />
        </Card>
      )
    }
    return (
      <div className="grid gap-3">
        <section className="grid grid-cols-3 gap-3">
          <StatTile
            label="Today"
            value={todayQuestions}
            hint="questions"
            tone="mint"
            chart={<TrendLine points={trend} height={54} />}
          />
          <StatTile
            label="Routine"
            value={`${todayQuestions}/${dailyGoalQuestions}`}
            hint="daily goal"
            tone="butter"
          />
          <StatTile
            label="Points"
            value={totalXp.toLocaleString()}
            hint={me ? `Level ${me.level}` : 'XP earned'}
            tone="lilac"
          />
        </section>
        {todayQuestions === 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-jf-md border-2 border-cream-300 bg-paper-50 px-4 py-3">
            <span className="text-[13px] font-bold text-ink-600">
              Nothing logged today yet.
            </span>
            <Button
              variant="neutral"
              className="h-9 min-w-0 px-4 text-[13px]"
              onClick={() => navigate('/practice')}
            >
              Start today’s session
            </Button>
          </div>
        )}
      </div>
    )
  }

  function renderStreak() {
    if (progressQuery.isLoading) return <SkeletonCard />
    if (progressQuery.isError) {
      return (
        <Card>
          <SectionError
            title="Streak could not load"
            onRetry={() => {
              void progressQuery.refetch()
            }}
          />
        </Card>
      )
    }
    if (!progress || (progress.attemptsCount === 0 && currentStreak === 0)) {
      return (
        <Card>
          <CompactEmpty
            icon={<Flame size={26} aria-hidden="true" />}
            title="No streak yet"
            description="Answer a few questions today to start your streak."
            actionLabel="Start studying"
            onAction={() => navigate('/practice')}
          />
        </Card>
      )
    }
    return (
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <p className="lab">This week</p>
          <span className="text-[13px] font-extrabold text-ink-900">
            {currentStreak} day streak
          </span>
        </div>
        <WeeklyStreak days={week.days} today={week.today} />
        <div
          className="mt-4 inline-block px-4 py-2 text-[12px] font-extrabold uppercase"
          style={{
            background: 'var(--pk-sky-300)',
            border: '2px solid var(--pk-line)',
            boxShadow: '3px 3px 0 var(--pk-line)',
            borderRadius: 6,
            transform: 'rotate(-3deg)',
          }}
        >
          Daily goal <span className="block text-[16px]">{dailyGoalQuestions} Qs</span>
        </div>
        {!week.activeToday && (
          <Button
            block
            variant="neutral"
            className="mt-4 h-10 text-[13px]"
            onClick={() => navigate('/practice')}
          >
            Keep your streak alive today
          </Button>
        )}
      </Card>
    )
  }

  function renderSquad() {
    if (squadsQuery.isLoading) return <SkeletonCard />
    if (squadsQuery.isError) {
      return (
        <Card>
          <SectionError
            title="Squads could not load"
            onRetry={() => {
              void squadsQuery.refetch()
            }}
          />
        </Card>
      )
    }
    const squad = squadsQuery.data?.[0]
    if (!squad) {
      return (
        <Card>
          <CompactEmpty
            icon={<Swords size={26} aria-hidden="true" />}
            title="No squad yet"
            description="Study together with friends and climb the weekly XP board."
            actionLabel="Join or create a squad"
            onAction={onOpenSquad}
          />
        </Card>
      )
    }
    return (
      <button type="button" className="out flex items-center gap-3 text-left" onClick={onOpenSquad}>
        <span
          className="grid h-11 w-11 flex-none place-items-center rounded-xl border-2 border-line text-[20px]"
          style={{ background: 'var(--pk-lilac-300)' }}
          aria-hidden="true"
        >
          {squad.emoji || <Swords size={20} />}
        </span>
        <span className="flex-1">
          <b className="block text-[15px]">{squad.name}</b>
          <span className="text-[12px] font-bold text-ink-600">
            Rank #{squad.rank} · {squad.memberCount}{' '}
            {squad.memberCount === 1 ? 'member' : 'members'} · {squad.weeklyXp.toLocaleString()} XP
            this week
          </span>
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    )
  }

  function renderQuickLinks() {
    return (
      <section className="grid gap-2">
        <div className="flex items-end justify-between">
          <h2 className="text-[20px]">Quick links</h2>
          <span className="lab">Jump back in</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            className="out flex items-center gap-2.5 text-left"
            onClick={() => navigate('/flashcards')}
          >
            <span
              className="grid h-10 w-10 flex-none place-items-center rounded-xl border-2 border-line"
              style={{ background: 'var(--pk-lilac-300)' }}
              aria-hidden="true"
            >
              <Brain size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[14px]">Flashcards</b>
              <span className="block text-[11px] font-bold text-ink-600">Quick recall</span>
            </span>
            <ChevronRight size={16} className="flex-none" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="out flex items-center gap-2.5 text-left"
            onClick={() => navigate('/papers')}
          >
            <span
              className="grid h-10 w-10 flex-none place-items-center rounded-xl border-2 border-line"
              style={{ background: 'var(--pk-butter-300)' }}
              aria-hidden="true"
            >
              <ClipboardList size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[14px]">Paper Rush</b>
              <span className="block text-[11px] font-bold text-ink-600">Past questions</span>
            </span>
            <ChevronRight size={16} className="flex-none" aria-hidden="true" />
          </button>
        </div>
      </section>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-28 pt-4 lg:max-w-6xl lg:gap-6 lg:px-8 lg:pb-10">
      <section
        className="relative overflow-hidden border-2 border-line p-5 shadow-lip"
        style={{
          background: 'linear-gradient(135deg, var(--pk-sky-300) 0%, var(--pk-mint-100) 100%)',
          borderRadius: 'var(--pk-r-xl)',
        }}
      >
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full border-2 border-line/10 bg-paper-50/40"
          aria-hidden="true"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
              JAMB {examYear}
            </span>
            <p className="lab mt-3">Hello, {firstName}</p>
            <h1 className="mt-1 text-[26px] leading-tight">
              {daysToExam > 0 ? `${daysToExam} days to JAMB` : 'JAMB is here — let’s go'}
            </h1>
            <p className="mt-1 text-[13px] font-bold text-ink-900/70">
              Target {targetScore}/400 · {dailyGoalQuestions} questions/day
            </p>
          </div>
          <span
            className="grid h-14 w-14 flex-none place-items-center rounded-full border-2 border-line bg-paper-50 text-[20px] font-extrabold shadow-lip"
            aria-hidden="true"
          >
            {displayName.slice(0, 1).toUpperCase()}
          </span>
        </div>
        <div className="relative mt-4 flex flex-wrap gap-2">
          <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
            <Flame size={13} aria-hidden="true" /> {currentStreak} day streak
          </span>
          {me && (
            <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
              Readiness {Math.round(me.readiness)}%
            </span>
          )}
          <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
            {subjectItems.length} subjects
          </span>
        </div>
      </section>

      {meQuery.isError && progressQuery.isError && (
        <Card>
          <ErrorState
            title="We couldn’t reach PrepKit"
            description="Check your connection or sign in again to sync your plan."
            onRetry={() => {
              void meQuery.refetch()
              void progressQuery.refetch()
            }}
          />
        </Card>
      )}

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-3 lg:items-start lg:gap-6">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <section>
            <div className="mb-2 flex items-end justify-between">
              <h2 className="text-[20px]">Your subjects</h2>
              <span className="lab">{subjectItems.length} active</span>
            </div>
            {renderSubjects()}
          </section>

          {renderHero()}
          {renderFocus()}
          {renderStats()}
          {renderQuickLinks()}

          <section
            className="relative p-5"
            style={{ background: 'var(--pk-lime-300)', borderRadius: 'var(--pk-r-lg)' }}
          >
            <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
              Your edge
            </p>
            <h3 className="mt-1 text-[18px]">Repeated Topics</h3>
            <p className="mt-1 text-sm font-bold text-ink-900/70">
              The topics JAMB asks most often. The top 20% carry about 62% of the marks.
            </p>
            <button
              type="button"
              className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold underline underline-offset-4"
              onClick={onOpenMarksMap}
            >
              <MapIcon size={16} aria-hidden="true" /> See repeated topics
            </button>
            <Sticker tone="butter" width={92} rotate={9} className="absolute -right-2 -top-3">
              62%
            </Sticker>
          </section>
        </div>

        <div className="flex flex-col gap-5">
          {renderStreak()}

          <button
            type="button"
            className="out flex items-center gap-3 text-left"
            onClick={onOpenSimulator}
          >
            <span
              className="grid h-11 w-11 flex-none place-items-center rounded-xl"
              style={{ background: 'var(--pk-coral-300)', border: '2px solid var(--pk-line)' }}
            >
              <Clock size={20} aria-hidden="true" />
            </span>
            <span className="flex-1">
              <b className="block text-[15px]">Full CBT mock</b>
              <span className="text-[12px] font-bold text-ink-600">Timed · works offline</span>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          {renderSquad()}

          <button type="button" className="lnk self-start" onClick={onOpenProgress}>
            See my progress →
          </button>
        </div>
      </div>
    </main>
  )
}
