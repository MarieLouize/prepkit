import { lazy, Suspense, useMemo } from 'react'
import type { OptionKey } from '@prepkit/shared'
import { Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ROUTES, pathForView } from './routes'
import { useAppStore } from './state/appStore'
import { useAuthStore } from './state/authStore'
import { Toaster } from './components/Toaster'
import EarnEffects from './components/EarnEffects'
import AuthBootstrap from './components/AuthBootstrap'
import AnalyticsTracker from './components/AnalyticsTracker'
import ThemeSync from './components/ThemeSync'
import GlobalHotkeys from './components/GlobalHotkeys'
import PageLoader from './components/PageLoader'
import SessionRunner from './components/SessionRunner'
import { Card } from './components/ui'
import { ErrorState } from './components/primitives'
import AppLayout from './layouts/AppLayout'
import { AuthLayout, BareLayout, FlowLayout } from './layouts/Shells'
import { GuestOnly, RequireAuth, RequireSetup, RootRedirect } from './routing/guards'
import { biologyDiagnostic } from './data/biology-diagnostic'
import { subjectMeta } from './data/subjects'
import {
  allLessons,
  drillQuestions,
  lessonForTopic,
  topicFromSlug,
} from './data/mock'
import { findTopicAnywhere, isAuthored, nextTopicInPath } from './data/syllabus'
import { newSessionId } from './data/practice'
import { paperByYear, paperQuestions } from './data/pastPapers'
import { scoreDiagnostic } from './lib/score'
import { api } from './lib/api'
import { diagnosticResultFromSession } from './lib/sessionResult'
import { slugify } from './lib/slug'

const Welcome = lazy(() => import('./screens/Welcome'))
const SignUp = lazy(() => import('./screens/auth/SignUp'))
const Login = lazy(() => import('./screens/auth/Login'))
const Verify = lazy(() => import('./screens/auth/Verify'))
const ForgotPassword = lazy(() => import('./screens/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./screens/auth/ResetPassword'))
const AuthCallback = lazy(() => import('./screens/auth/AuthCallback'))
const Join = lazy(() => import('./screens/auth/Join'))
const OnboardingIdentity = lazy(() => import('./screens/onboarding/Identity'))
const OnboardingSubjects = lazy(() => import('./screens/onboarding/Subjects'))
const OnboardingTarget = lazy(() => import('./screens/onboarding/Target'))
const OnboardingReady = lazy(() => import('./screens/onboarding/Ready'))
const Home = lazy(() => import('./screens/Home'))
const Progress = lazy(() => import('./screens/Progress'))
const PracticeHub = lazy(() => import('./screens/PracticeHub'))
const DiagnosticIntro = lazy(() => import('./screens/DiagnosticIntro'))
const DiagnosticSession = lazy(() => import('./screens/DiagnosticSession'))
const MockHistory = lazy(() => import('./screens/MockHistory'))
const MockLanding = lazy(() => import('./screens/MockLanding'))
const Result = lazy(() => import('./screens/Result'))
const MarksMap = lazy(() => import('./screens/MarksMap'))
const LearnHub = lazy(() => import('./screens/LearnHub'))
const SubjectPath = lazy(() => import('./screens/SubjectPath'))
const Lesson = lazy(() => import('./screens/Lesson'))
const TopicLesson = lazy(() => import('./screens/TopicLesson'))
const Checkpoint = lazy(() => import('./screens/Checkpoint'))
const Drill = lazy(() => import('./screens/Drill'))
const Flashcards = lazy(() => import('./screens/Flashcards'))
const FlashcardsHub = lazy(() => import('./screens/FlashcardsHub'))
const Quiz = lazy(() => import('./screens/Quiz'))
const DailyChallenge = lazy(() => import('./screens/DailyChallenge'))
const PastPapers = lazy(() => import('./screens/PastPapers'))
const ClashPlay = lazy(() => import('./screens/ClashPlay'))
const Simulator = lazy(() => import('./screens/Simulator'))
const Review = lazy(() => import('./screens/Review'))
const ReviewQueue = lazy(() => import('./screens/ReviewQueue'))
const SquadsHub = lazy(() => import('./screens/SquadsHub'))
const SquadDetail = lazy(() => import('./screens/SquadDetail'))
const SquadMembers = lazy(() => import('./screens/SquadMembers'))
const SquadSettings = lazy(() => import('./screens/SquadSettings'))
const Leaderboard = lazy(() => import('./screens/Leaderboard'))
const Achievements = lazy(() => import('./screens/Achievements'))
const Referrals = lazy(() => import('./screens/Referrals'))
const Challenge = lazy(() => import('./screens/Challenge'))
const Subscription = lazy(() => import('./screens/Subscription'))
const SubscriptionCheckout = lazy(() => import('./screens/SubscriptionCheckout'))
const SubscriptionSuccess = lazy(() => import('./screens/SubscriptionSuccess'))
const SubscriptionManage = lazy(() => import('./screens/SubscriptionManage'))
const Parent = lazy(() => import('./screens/Parent'))
const About = lazy(() => import('./screens/About'))
const Help = lazy(() => import('./screens/Help'))
const Feedback = lazy(() => import('./screens/Feedback'))
const Changelog = lazy(() => import('./screens/Changelog'))
const Privacy = lazy(() => import('./screens/legal/Privacy'))
const Terms = lazy(() => import('./screens/legal/Terms'))
const Disclaimer = lazy(() => import('./screens/legal/Disclaimer'))
const SettingsAccount = lazy(() => import('./screens/settings/SettingsAccount'))
const SettingsStudy = lazy(() => import('./screens/settings/SettingsStudy'))
const SettingsNotifications = lazy(() => import('./screens/settings/SettingsNotifications'))
const SettingsPrivacy = lazy(() => import('./screens/settings/SettingsPrivacy'))
const SettingsAppearance = lazy(() => import('./screens/settings/SettingsAppearance'))
const SettingsOffline = lazy(() => import('./screens/settings/SettingsOffline'))
const SettingsSubscription = lazy(() => import('./screens/settings/SettingsSubscription'))
const SettingsHelp = lazy(() => import('./screens/settings/SettingsHelp'))
const SettingsAbout = lazy(() => import('./screens/settings/SettingsAbout'))
const SettingsDanger = lazy(() => import('./screens/settings/SettingsDanger'))
const Notifications = lazy(() => import('./screens/Notifications'))
const Search = lazy(() => import('./screens/Search'))
const Settings = lazy(() => import('./screens/Settings'))
const Admin = lazy(() => import('./screens/Admin'))
const Institutions = lazy(() => import('./screens/Institutions'))
const PublicProfile = lazy(() => import('./screens/PublicProfile'))
const Gallery = lazy(() => import('./screens/Gallery'))
const KitchenSink = lazy(() => import('./screens/KitchenSink'))
const NotFound = lazy(() => import('./screens/NotFound'))
const ErrorPage = lazy(() => import('./screens/ErrorPage'))
const Offline = lazy(() => import('./screens/Offline'))
const Maintenance = lazy(() => import('./screens/Maintenance'))
const Unauthorized = lazy(() => import('./screens/Unauthorized'))

function useRealUser(): boolean {
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  return status === 'authenticated' && !isDemo
}

function HomePage() {
  const navigate = useNavigate()
  const gems = useAppStore((state) => state.gems)
  const streak = useAppStore((state) => state.streak)
  const resetDiagnostic = useAppStore((state) => state.resetDiagnostic)

  return (
    <Home
      xp={gems}
      streak={streak}
      onStartChallenge={() => {
        resetDiagnostic()
        navigate(ROUTES.diagnostic)
      }}
      onOpenMarksMap={() => navigate(ROUTES.marksMap)}
      onOpenSquad={() => navigate(ROUTES.squad)}
      onOpenSimulator={() => navigate(ROUTES.simulator)}
      onOpenProgress={() => navigate(ROUTES.progress)}
      onOpenSubject={(code) => {
        const meta = subjectMeta(code)
        if (meta) navigate(`/learn/${meta.slug}`)
      }}
    />
  )
}

function WelcomePage() {
  const navigate = useNavigate()
  const loginDemo = useAuthStore((state) => state.loginDemo)

  return (
    <Welcome
      onStart={() => navigate(ROUTES.signup)}
      onLogin={() => navigate(ROUTES.login)}
      onDemo={() => {
        loginDemo()
        navigate(ROUTES.home)
      }}
      onPreview={() => navigate(ROUTES.gallery)}
      onDiagnostic={() => navigate(ROUTES.diagnostic)}
    />
  )
}

function ResultPage() {
  const navigate = useNavigate()
  const { sessionId } = useParams()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  const realUser = useRealUser()
  const answers = useAppStore((state) => state.diagAnswers)
  const coins = useAppStore((state) => state.coins)
  const resetDiagnostic = useAppStore((state) => state.resetDiagnostic)
  const sessionQuery = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => api.sessions.get(sessionId!),
    enabled: realUser && Boolean(sessionId),
  })
  const localResult = useMemo(
    () => (Object.keys(answers).length > 0 ? scoreDiagnostic(biologyDiagnostic, answers) : null),
    [answers],
  )
  const result = useMemo(
    () => (sessionQuery.data?.result ? diagnosticResultFromSession(sessionQuery.data.result) : localResult),
    [sessionQuery.data, localResult],
  )

  if (realUser && sessionId && sessionQuery.isLoading) return <PageLoader />

  if (!result) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card>
          <ErrorState
            title={realUser && sessionId ? 'Could not load your result' : 'No result yet'}
            description="Take a diagnostic to see your score and weak topics."
            onRetry={() => navigate(ROUTES.diagnostic)}
          />
        </Card>
      </main>
    )
  }

  return (
    <Result
      result={result}
      coins={coins}
      backLabel={authenticated ? 'Practice' : 'Welcome'}
      onHome={() => navigate(authenticated ? ROUTES.practice : ROUTES.welcome)}
      onRetry={() => {
        resetDiagnostic()
        navigate(ROUTES.diagnostic)
      }}
    />
  )
}

function MarksMapPage() {
  const { subject } = useParams()

  return <MarksMap subject={subject} />
}

function LessonPage() {
  const navigate = useNavigate()
  const { lessonId } = useParams()
  const realUser = useRealUser()
  if (realUser && lessonId) {
    return <TopicLesson topicId={lessonId} onBack={() => navigate('/learn')} />
  }
  const lesson = allLessons[lessonId ?? ''] ?? lessonForTopic('Cell biology')
  const next = nextTopicInPath('BIO', lesson.topic)

  return (
    <Lesson
      lesson={lesson}
      onBack={() => navigate(`/learn/biology?topic=${slugify(lesson.topic)}`)}
      onBackToPath={() => navigate('/learn/biology')}
      onNextTopic={
        next ? () => navigate(`/learn/biology?topic=${slugify(next.topic)}`) : undefined
      }
    />
  )
}

function CheckpointPage() {
  const navigate = useNavigate()
  const { lessonId } = useParams()
  const lesson = allLessons[lessonId ?? ''] ?? lessonForTopic('Cell biology')
  const next = nextTopicInPath('BIO', lesson.topic)

  return (
    <Checkpoint
      lesson={lesson}
      onDone={() => navigate(`/learn/biology?topic=${slugify(lesson.topic)}`)}
      onBack={() => navigate(`/lesson/${lesson.id}`)}
      onBackToPath={() => navigate('/learn/biology')}
      onNextTopic={
        next ? () => navigate(`/learn/biology?topic=${slugify(next.topic)}`) : undefined
      }
    />
  )
}

function DrillPage() {
  const navigate = useNavigate()
  const { topicId } = useParams()
  const [drillParams] = useSearchParams()
  const realUser = useRealUser()
  const requestedDrillCount = Number(drillParams.get('count'))
  const drillCount = [5, 10, 20, 50].includes(requestedDrillCount) ? requestedDrillCount : 5
  const topicQuery = useQuery({
    queryKey: ['topic', topicId],
    queryFn: () => api.content.topic(topicId!),
    enabled: realUser && Boolean(topicId),
  })
  const questionsQuery = useQuery({
    queryKey: ['practice', 'topic', topicId, 'drill', drillCount],
    queryFn: () =>
      api.practice.questions({
        subject: topicQuery.data!.subject,
        topicId: topicId!,
        count: drillCount,
      }),
    enabled: realUser && Boolean(topicId) && Boolean(topicQuery.data?.subject),
  })

  if (realUser) {
    if (topicQuery.isLoading || questionsQuery.isLoading) return <PageLoader />
    if (topicQuery.isError || questionsQuery.isError || !topicQuery.data) {
      return (
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
          <Card>
            <ErrorState
              title="Could not load this topic drill"
              description="Check your connection and try again."
              onRetry={() => {
                void topicQuery.refetch()
                void questionsQuery.refetch()
              }}
            />
          </Card>
        </main>
      )
    }
    const meta = subjectMeta(topicQuery.data.subject)
    const backTo = meta ? `/learn/${meta.slug}?topic=${topicQuery.data.id}` : '/learn'
    const questions = (questionsQuery.data ?? []).map((question) => ({
      id: question.id,
      topic: question.topicId,
      stem: question.stem,
      options: question.options as Record<OptionKey, string>,
      answer: question.answer as OptionKey,
      explanation: question.explanation ?? '',
    }))
    return (
      <Drill
        topic={topicQuery.data.title}
        questions={questions}
        onDone={() => navigate(backTo)}
        onBack={() => navigate(backTo)}
      />
    )
  }

  const resolved = findTopicAnywhere(topicId ?? 'cell-biology')
  const topic = resolved?.topic.topic ?? topicFromSlug(topicId ?? 'cell-biology')
  const backTo =
    resolved && isAuthored(resolved.meta.code)
      ? `/learn/${resolved.meta.slug}?topic=${slugify(topic)}`
      : '/practice'

  return (
    <Drill
      topic={topic}
      questions={drillQuestions(topic)}
      onDone={() => navigate(backTo)}
      onBack={() => navigate(backTo)}
    />
  )
}

function PaperRunPage() {
  const navigate = useNavigate()
  const { subject, year } = useParams()
  const [paperParams] = useSearchParams()
  const realUser = useRealUser()
  const profile = useAuthStore((state) => state.profile)
  const fallbackCode = profile.subjects[0] ?? 'ENG'
  const subjectCode = (subject ?? fallbackCode).toUpperCase()
  const meta = subjectMeta(subjectCode)
  const code = meta?.code ?? 'ENG'
  const parsedYear = Number(year ?? '2024')
  const paperYear = Number.isFinite(parsedYear) && parsedYear >= 2006 && parsedYear <= 2025 ? parsedYear : 2024
  const demoPaper = paperByYear(paperYear) ?? paperByYear(2024)!
  const requestedCount = Number(paperParams.get('count'))
  const paperCount =
    [10, 20, 50].includes(requestedCount) ? requestedCount : 20
  const paperQuery = useQuery({
    queryKey: ['practice', 'paper', code, paperYear, paperCount],
    queryFn: () => api.practice.questions({ subject: code, year: paperYear, count: paperCount }),
    enabled: realUser,
  })
  const questions = useMemo(
    () =>
      realUser
        ? (paperQuery.data ?? []).map((question) => ({
            id: question.id,
            topic: question.topicId,
            stem: question.stem,
            options: question.options as Record<OptionKey, string>,
            answer: question.answer as OptionKey,
            explanation: question.explanation ?? '',
          }))
        : paperQuestions(demoPaper.year),
    [demoPaper.year, paperQuery.data, realUser],
  )

  if (realUser && paperQuery.isLoading) return <PageLoader />
  if (realUser && paperQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card>
          <ErrorState
            title="Could not load this paper"
            description="Check your connection and try again."
            onRetry={() => void paperQuery.refetch()}
          />
        </Card>
      </main>
    )
  }
  if (realUser && questions.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card>
          <ErrorState
            title="No questions for this paper"
            description="Try another subject or year from Paper Rush."
            onRetry={() => navigate('/papers')}
          />
        </Card>
      </main>
    )
  }

  return (
    <Drill
      mode="paper"
      topic={`${meta?.name ?? code} · ${paperYear} paper`}
      questions={questions}
      onDone={() => navigate('/papers')}
      onBack={() => navigate('/papers')}
    />
  )
}

function SimulatorSession() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { sessionId = 'demo' } = useParams()
  const setExam = useAppStore((state) => state.setExam)
  const addXp = useAppStore((state) => state.addXp)
  const addCoins = useAppStore((state) => state.addCoins)
  const realUser = useRealUser()
  const sessionQuery = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => api.sessions.get(sessionId),
    enabled: realUser && Boolean(sessionId),
  })

  if (!realUser) {
    return (
      <Simulator
        questions={biologyDiagnostic}
        onBack={() => navigate(ROUTES.simulator)}
        onComplete={(result, answers) => {
          setExam({ result, answers })
          navigate(`/mock/${sessionId}/result`, { replace: true })
        }}
      />
    )
  }

  if (sessionQuery.isLoading) return <PageLoader />

  if (sessionQuery.isError || !sessionQuery.data) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card>
          <ErrorState
            title="Could not load this mock"
            description="The session may have expired. Start a new mock from the mock hub."
            onRetry={() => navigate(ROUTES.simulator)}
          />
        </Card>
      </main>
    )
  }

  const session = sessionQuery.data
  if (session.status === 'submitted') {
    return <Navigate to={`/mock/${sessionId}/result`} replace />
  }
  if (!session.questions || session.questions.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card>
          <ErrorState
            title="No questions in this mock"
            description="Start a new mock from the mock hub."
            onRetry={() => navigate(ROUTES.simulator)}
          />
        </Card>
      </main>
    )
  }

  async function submit(answers: Array<{ questionId: string; chosen?: string | null; ms?: number }>) {
    const result = await api.sessions.submit(sessionId, answers)
    if (result.rewards.xpGained > 0) addXp(result.rewards.xpGained)
    if (result.rewards.gemsGained > 0) addCoins(result.rewards.gemsGained)
    queryClient.setQueryData(['session', sessionId], (old: unknown) => {
      if (!old || typeof old !== 'object') return old
      return { ...(old as Record<string, unknown>), status: 'submitted', result }
    })
    void queryClient.invalidateQueries({ queryKey: ['sessions'] })
    void queryClient.invalidateQueries({ queryKey: ['me'] })
    void queryClient.invalidateQueries({ queryKey: ['progress'] })
    navigate(`/mock/${sessionId}/result`, { replace: true })
  }

  return (
    <SessionRunner
      title="Mock exam"
      questions={session.questions}
      durationMinutes={session.durationMinutes}
      showStartSlide
      onExit={() => navigate(ROUTES.simulator)}
      onSubmit={submit}
    />
  )
}

function MockResultPage() {
  const navigate = useNavigate()
  const { sessionId = 'demo' } = useParams()
  const exam = useAppStore((state) => state.exam)
  const coins = useAppStore((state) => state.coins)
  const realUser = useRealUser()
  const sessionQuery = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => api.sessions.get(sessionId),
    enabled: realUser && Boolean(sessionId),
  })

  if (realUser && sessionQuery.isLoading) return <PageLoader />

  const result = sessionQuery.data?.result
    ? diagnosticResultFromSession(sessionQuery.data.result)
    : exam?.result ?? null

  if (!result) {
    return (
      <Review
        result={null}
        backLabel="Mock hub"
        onDone={() => navigate(ROUTES.simulator)}
        onRetry={() => navigate(ROUTES.simulator)}
      />
    )
  }

  return (
    <Result
      title="Mock exam"
      backLabel="Mock hub"
      result={result}
      coins={coins}
      onHome={() => navigate(ROUTES.simulator)}
      onRetry={() => navigate(ROUTES.simulator)}
      onReview={() => navigate(`/mock/${sessionId}/review`)}
    />
  )
}

function MockReviewPage() {
  const navigate = useNavigate()
  const { sessionId } = useParams()
  const exam = useAppStore((state) => state.exam)
  const realUser = useRealUser()
  const sessionQuery = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => api.sessions.get(sessionId!),
    enabled: realUser && Boolean(sessionId),
  })

  if (realUser && sessionQuery.isLoading) return <PageLoader />

  const result = sessionQuery.data?.result
    ? diagnosticResultFromSession(sessionQuery.data.result)
    : exam?.result ?? null

  return (
    <Review
      result={result}
      backLabel="Mock hub"
      onDone={() => navigate(ROUTES.simulator)}
      onRetry={() => navigate(ROUTES.simulator)}
    />
  )
}

function ReviewQueuePage() {
  const navigate = useNavigate()
  return <ReviewQueue onBack={() => navigate(ROUTES.home)} />
}

function ProfileRedirect() {
  const profile = useAuthStore((state) => state.profile)
  const username = slugify(profile.name) || 'scholar'
  return <Navigate to={`/profile/${username}`} replace />
}

function GalleryPage() {
  const navigate = useNavigate()
  return (
    <Gallery onBack={() => navigate(ROUTES.home)} onNavigate={(view) => navigate(pathForView(view))} />
  )
}

export default function App() {
  return (
    <>
      <Toaster />
      <EarnEffects />
      <AuthBootstrap />
      <AnalyticsTracker />
      <ThemeSync />
      <GlobalHotkeys />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<RootRedirect />} />

          <Route element={<GuestOnly />}>
            <Route element={<AuthLayout />}>
              <Route path="/welcome" element={<WelcomePage />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/login" element={<Login />} />
              <Route path="/verify" element={<Verify />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/join" element={<Join />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
            </Route>
          </Route>

          <Route element={<RequireSetup />}>
            <Route element={<AuthLayout />}>
              <Route path="/onboarding" element={<Navigate to={ROUTES.onboardingIdentity} replace />} />
              <Route path="/onboarding/identity" element={<OnboardingIdentity />} />
              <Route path="/onboarding/subjects" element={<OnboardingSubjects />} />
              <Route path="/onboarding/target" element={<OnboardingTarget />} />
              <Route path="/onboarding/ready" element={<OnboardingReady />} />
            </Route>
          </Route>

          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/home" element={<HomePage />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="/practice" element={<PracticeHub />} />
              <Route path="/mock" element={<MockLanding />} />
              <Route path="/papers" element={<PastPapers />} />
              <Route path="/flashcards" element={<FlashcardsHub />} />
              <Route path="/learn" element={<LearnHub />} />
              <Route path="/learn/:subject" element={<SubjectPath />} />
              <Route path="/marks-map" element={<MarksMapPage />} />
              <Route path="/marks-map/:subject" element={<MarksMapPage />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/leaderboard/:scope" element={<Leaderboard />} />
            </Route>

            <Route element={<FlowLayout />}>
              <Route path="/lesson" element={<LessonPage />} />
              <Route path="/lesson/:lessonId" element={<LessonPage />} />
              <Route path="/lesson/checkpoint" element={<CheckpointPage />} />
              <Route path="/lesson/:lessonId/checkpoint" element={<CheckpointPage />} />
              <Route path="/drill" element={<DrillPage />} />
              <Route path="/drill/:topicId" element={<DrillPage />} />
              <Route path="/quiz/:topicId" element={<Quiz />} />
              <Route path="/daily" element={<DailyChallenge />} />
              <Route path="/papers/:year" element={<PaperRunPage />} />
              <Route path="/papers/:subject/:year" element={<PaperRunPage />} />
              <Route path="/clash/:code/play" element={<ClashPlay />} />
              <Route path="/flashcards/:topicId" element={<Flashcards />} />
              <Route path="/mock/history" element={<MockHistory />} />
              <Route path="/mock/:sessionId" element={<SimulatorSession />} />
              <Route path="/mock/:sessionId/result" element={<MockResultPage />} />
              <Route path="/mock/:sessionId/review" element={<MockReviewPage />} />
              <Route path="/mock/review" element={<MockReviewPage />} />
              <Route path="/review" element={<ReviewQueuePage />} />
              <Route path="/review/:cardId" element={<ReviewQueuePage />} />
              <Route path="/squad" element={<Navigate to="/squads" replace />} />
              <Route path="/squads" element={<SquadsHub />} />
              <Route path="/squad/:squadId" element={<SquadDetail />} />
              <Route path="/squad/:squadId/members" element={<SquadMembers />} />
              <Route path="/squad/:squadId/settings" element={<SquadSettings />} />
              <Route path="/achievements" element={<Achievements />} />
              <Route path="/referrals" element={<Referrals />} />
              <Route path="/subscription" element={<Subscription />} />
              <Route path="/subscription/checkout" element={<SubscriptionCheckout />} />
              <Route path="/subscription/success" element={<SubscriptionSuccess />} />
              <Route path="/subscription/callback" element={<SubscriptionSuccess />} />
              <Route path="/subscription/manage" element={<SubscriptionManage />} />
              <Route path="/settings/account" element={<SettingsAccount />} />
              <Route path="/settings/study" element={<SettingsStudy />} />
              <Route path="/settings/notifications" element={<SettingsNotifications />} />
              <Route path="/settings/privacy" element={<SettingsPrivacy />} />
              <Route path="/settings/appearance" element={<SettingsAppearance />} />
              <Route path="/settings/offline" element={<SettingsOffline />} />
              <Route path="/settings/subscription" element={<SettingsSubscription />} />
              <Route path="/settings/help" element={<SettingsHelp />} />
              <Route path="/settings/about" element={<SettingsAbout />} />
              <Route path="/feedback" element={<Feedback />} />
              <Route path="/settings/danger" element={<SettingsDanger />} />
              <Route path="/parent" element={<Parent />} />
              <Route path="/parent/:studentId" element={<Parent />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/search" element={<Search />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/institutions" element={<Institutions />} />
            </Route>
          </Route>

          <Route element={<FlowLayout />}>
            <Route path="/practice/diagnostic" element={<DiagnosticIntro />} />
            <Route path="/practice/diagnostic/:sessionId" element={<DiagnosticSession />} />
            <Route path="/practice/result" element={<ResultPage />} />
            <Route path="/practice/result/:sessionId" element={<ResultPage />} />
            <Route path="/profile" element={<ProfileRedirect />} />
            <Route path="/profile/:username" element={<PublicProfile />} />
            <Route path="/challenge/:code" element={<Challenge />} />
            <Route path="/about" element={<About />} />
            <Route path="/help" element={<Help />} />
            <Route path="/legal/privacy" element={<Privacy />} />
            <Route path="/legal/terms" element={<Terms />} />
            <Route path="/changelog" element={<Changelog />} />
            <Route path="/disclaimer" element={<Disclaimer />} />
          </Route>

          <Route path="/dev/screens" element={<GalleryPage />} />
          <Route path="/dev/components" element={<KitchenSink />} />

          <Route element={<BareLayout />}>
            <Route path="/404" element={<NotFound />} />
            <Route path="/error" element={<ErrorPage />} />
            <Route path="/offline" element={<Offline />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
