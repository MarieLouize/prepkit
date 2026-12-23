import type { AttemptMode } from '@prepkit/shared'
import { supabase } from './supabase'

const configuredApiUrl = import.meta.env.VITE_API_URL
const API_URL = (
  configuredApiUrl ?? (import.meta.env.DEV ? 'http://localhost:4000' : '')
).replace(/\/$/, '')

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body !== undefined && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (supabase) {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 20_000)
  if (init.signal) {
    if (init.signal.aborted) controller.abort()
    else init.signal.addEventListener('abort', () => controller.abort(), { once: true })
  }
  let response: Response
  try {
    response = await fetch(`${API_URL}/v1${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('The request timed out. Check your connection and try again.', 408, 'TIMEOUT')
    }
    throw new ApiError('Could not reach the PrepKit API. Check your connection and try again.', 0, 'NETWORK')
  } finally {
    window.clearTimeout(timeout)
  }
  if (!response.ok) {
    let message = response.statusText
    let code: string | undefined
    try {
      const body = (await response.json()) as { message?: string; code?: string; error?: string }
      message = body.message ?? body.error ?? message
      code = body.code
    } catch {
      // ignore non-json errors
    }
    throw new ApiError(message, response.status, code)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export interface ProfileSummary {
  id: string
  email: string | null
  name: string
  examYear: number
  state: string
  targetCourse: string
  targetScore: number
  dailyGoal: string
  dailyGoalQuestions: number
  subjects: string[]
  setupComplete: boolean
  xp: number
  gems: number
  level: number
  levelProgress: { level: number; currentXp: number; nextLevelXp: number; progressPct: number }
  streak: number
  longestStreak: number
  freezes: number
  lastActiveDate: string | null
  readiness: number
  subscriptionTier: string
  isAdmin?: boolean
  role?: string
  preferences?: Record<string, unknown>
  entitlement: {
    tier: 'free' | 'premium'
    isPremium: boolean
    priceNgn: number
    freeSubject: string
    fullAccessSubjects: 'all' | string[]
    previewQuestionLimit: number
    previewMockAllowed: boolean
  }
}

export interface SyncAttemptInput {
  clientId: string
  questionId: string
  chosen?: string | null
  ms?: number
  mode?: AttemptMode
  answeredAt?: string | number
  errorType?: string
  sessionRef?: string
}

export interface SyncAttemptsResponse {
  accepted: number
  duplicates: string[]
  rejected: Array<{ clientId: string; reason: string }>
  xpGained: number
  gemsGained: number
  affectedTopics: string[]
  profile: ProfileSummary
}

export interface SanitizedQuestion {
  id: string
  subject: string
  year: number
  topicId: string
  stem: string
  options: Record<string, string>
  context?: string | null
}

export interface SessionResponse {
  id: string
  kind: 'diagnostic' | 'mock'
  subjectCodes: string[]
  status: string
  preview?: boolean
  startedAt: string
  submittedAt?: string | null
  durationMinutes: number | null
  questions?: SanitizedQuestion[]
  result?: SessionResult
}

export interface SessionResult {
  sessionId: string
  kind: 'diagnostic' | 'mock'
  preview?: boolean
  premiumPriceNgn?: number
  submittedAt: string
  correct: number
  total: number
  answered: number
  percentage: number
  predicted: number
  predictedLow: number
  predictedHigh: number
  percentile: number
  topPercent: number
  subjects: Array<{ subject: string; correct: number; total: number; score: number; low: number; high: number }>
  topics: Array<{ topicId: string; subject: string; correct: number; total: number; accuracy: number }>
  weakTopics: Array<{ topicId: string; subject: string; correct: number; total: number; accuracy: number }>
  review: Array<{
    questionId: string
    subject: string
    topicId: string
    stem: string
    options: Record<string, string>
    answer: string
    explanation: string | null
    context: string | null
    chosen: string | null
    correct: boolean
  }>
  rewards: { xpGained: number; gemsGained: number }
}

export interface DailyActivityRow {
  activity_date: string
  question_count: number
  xp_gained: number
  goal_bonus_awarded: boolean
}

export interface WeakTopic {
  topicId: string
  title: string
  subject: string
  yieldPct: number
  weightedYieldPct: number
  attempts: number
  accuracy: number
  state: string
  priorityScore: number
}

export interface ProgressResponse {
  profile: ProfileSummary
  readiness: {
    score: number
    weightedMastery: number
    consistency: number
    decay: number
    activeDaysLast14: number
    daysInactive: number
  }
  weakTopics: WeakTopic[]
  masteredTopics: number
  trackedTopics: number
  attemptedTopics: number
  attemptsCount: number
  reviewCount: number
  srsDueCount: number
  scoreTrend: Array<{
    id: string
    kind: string
    predicted: number | null
    percentile: number | null
    score: number | null
    submittedAt: string
    subjectCodes: string[]
  }>
  dailyActivity: DailyActivityRow[]
}

export interface DailyResponse {
  date: string
  questionIds: string[]
  completed: boolean
  completedAt: string | null
  score: number | null
  questions: SanitizedQuestion[]
}

export interface SquadSummary {
  id: string
  name: string
  emoji: string
  description: string | null
  privacy: string
  targetXp: number
  memberCount: number
  weeklyXp: number
  rank: number
  myRole?: string
}

export interface SessionListItem {
  id: string
  kind: 'diagnostic' | 'mock'
  subjectCodes: string[]
  status: string
  preview: boolean
  durationMinutes: number | null
  startedAt: string
  submittedAt: string | null
  score: number | null
  predicted: number | null
  percentile: number | null
}

export interface ReviewQuestion {
  id: string
  subject: string
  year: number
  topicId: string
  stem: string
  options: Record<string, string>
  answer: string
  explanation: string | null
  context: string | null
  topics?: string[]
  source?: Record<string, unknown>
}

export interface ReviewQueueResponse {
  reviewCount: number
  reviewItems: Array<{
    questionId: string
    subject: string
    topicId: string
    wrongCount: number
    consecutiveCorrect: number
    lastWrongAt: string
    question: ReviewQuestion | null
  }>
  srsDueCount: number
  srsDailyLimit: number | null
  srsAttemptsToday: number
  srsRemainingToday: number | null
  srsCards: Array<{
    questionId: string
    subject: string
    topicId: string
    ease: number
    intervalDays: number
    reps: number
    lapses: number
    dueAt: string
    lastReviewedAt: string | null
    question: ReviewQuestion | null
  }>
}

export interface NotificationItem {
  id: string
  kind: string
  title: string
  body: string
  data: Record<string, unknown>
  readAt: string | null
  createdAt: string
}

export interface NotificationsResponse {
  unreadCount: number
  items: NotificationItem[]
}

export interface AchievementItem {
  id: string
  title: string
  description: string
  icon: string | null
  category: string
  unlocked: boolean
  awardedAt: string | null
}

export interface LeaderboardRow {
  rank: number
  userId: string
  name: string
  state: string
  school: string
  xp: number
  totalXp: number
  level: number
  streak: number
  isMe: boolean
}

export interface LeaderboardResponse {
  scope: string
  period: string
  rows: LeaderboardRow[]
}

export interface ReferralSummary {
  code: string
  verifiedCount: number
  rewardedMilestones: number
  nextMilestone: number
  remaining: number
  rewardPerMilestone: { premiumMockCredits: number; requiredInvites: number }
  premiumMockCredits: number
  invites: Array<{
    id: string
    name: string
    status: string
    createdAt: string
    rewardedAt: string | null
  }>
}

export interface SubscriptionPlan {
  code: string
  name: string
  priceKobo: number
  priceNgn: number
  durationDays: number
}

export interface SubscriptionResponse {
  tier: string
  isPremium: boolean
  priceNgn: number
  subscriptionExpiresAt: string | null
  cancelAtPeriodEnd: boolean
  plans: SubscriptionPlan[]
  subscription: Record<string, unknown> | null
  transactions: Array<{
    reference: string
    plan_code: string
    amount_kobo: number
    status: string
    channel: string | null
    created_at: string
    paid_at: string | null
  }>
}

export interface CheckoutResponse {
  reference: string
  authorizationUrl: string
  accessCode: string | null
  amountKobo: number
  amountNgn: number
  planCode: string
}

export interface SquadMemberRow {
  userId: string
  name: string
  state: string
  school: string
  role: string
  weeklyXp: number
  totalXp: number
  streak: number
  isMe: boolean
  joinedAt: string
}

export interface SquadDetail {
  id: string
  name: string
  emoji: string
  description: string | null
  privacy: string
  targetXp: number
  ownerId: string
  inviteCode?: string
  memberCount: number
  weeklyXp: number
  members: SquadMemberRow[]
  createdAt: string
  isHost: boolean
  isMember: boolean
}

export interface ChallengeSummary {
  id: string
  creatorId: string
  opponentId: string | null
  subject: string
  topicId: string | null
  questionCount: number
  wagerGems: number
  status: string
  creatorScore: number | null
  opponentScore: number | null
  winnerId: string | null
  expiresAt: string
  settledAt: string | null
  createdAt: string
  isCreator: boolean
  isOpponent: boolean
  canSubmit: boolean
  questions?: SanitizedQuestion[]
}

export interface ParentInvite {
  id: string
  code: string
  expiresAt: string
  createdAt: string
}

export interface ParentStatus {
  invites: ParentInvite[]
  linkedParents: Array<{
    linkId: string
    parentId: string
    name: string
    email: string | null
    linkedAt: string
  }>
}

export interface ParentChild {
  linkId: string
  studentId: string
  name: string
  examYear: number
  state: string
  targetCourse: string
  targetScore: number
  streak: number
  xp: number
  readiness: number
  lastActiveDate: string | null
  linkedAt: string
}

export interface ContentPack {
  subject: string
  tier: string
  edition: string
  version: number
  bytes: number
  checksum: string
  topics: string[]
  questionCount: number
  url: string
  createdAt: string
}

export interface PublicProfileSummary {
  id: string
  name: string
  state: string
  examYear: number
  subjects: string[]
  xp: number
  gems: number
  streak: number
  readiness: number
  school: string
  achievements: Array<{
    id: string
    title: string
    icon: string | null
    category: string
    awardedAt: string
  }>
}

export interface FullQuestion extends SanitizedQuestion {
  answer: string
  explanation: string | null
}

export interface ContentTopic {
  id: string
  subject: string
  code: string
  title: string
  yieldPct: number
  weightedYieldPct: number
  totalQuestions: number
}

export interface ContentTopicDetail extends ContentTopic {
  subtopics: Array<{ id?: string; title?: string; details?: string[]; learningObjectives?: string[] }>
  learningObjectives: string[]
  appearance: Record<string, unknown>
}

export const api = {
  me: {
    get: () => request<ProfileSummary>('/me'),
    update: (patch: Record<string, unknown>) =>
      request<ProfileSummary>('/me', { method: 'PATCH', body: JSON.stringify(patch) }),
    remove: () =>
      request<{ ok: boolean }>('/me', {
        method: 'DELETE',
        body: JSON.stringify({ confirm: 'DELETE' }),
      }),
    export: () => request<Record<string, unknown>>('/me/export'),
  },
  attempts: {
    sync: (attempts: SyncAttemptInput[]) =>
      request<SyncAttemptsResponse>('/attempts/sync', {
        method: 'POST',
        body: JSON.stringify({ attempts }),
      }),
  },
  sessions: {
    create: (body: { kind: 'diagnostic' | 'mock'; subjectCodes?: string[] }) =>
      request<SessionResponse>('/sessions', { method: 'POST', body: JSON.stringify(body) }),
    list: (kind?: 'diagnostic' | 'mock') =>
      request<SessionListItem[]>(`/sessions${kind ? `?kind=${kind}` : ''}`),
    get: (id: string) => request<SessionResponse>(`/sessions/${id}`),
    submit: (id: string, answers: Array<{ questionId: string; chosen?: string | null; ms?: number }>) =>
      request<SessionResult>(`/sessions/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }),
  },
  daily: {
    get: () => request<DailyResponse>('/daily'),
  },
  squads: {
    list: () => request<SquadSummary[]>('/squads'),
    discover: () => request<SquadSummary[]>('/squads/discover'),
    leaderboard: () => request<SquadSummary[]>('/squads/leaderboard'),
    detail: (id: string) => request<SquadDetail>(`/squads/${id}`),
    create: (body: { name: string; emoji?: string; description?: string; privacy?: string; targetXp?: number }) =>
      request<SquadDetail>('/squads', { method: 'POST', body: JSON.stringify(body) }),
    join: (body: { squadId?: string; inviteCode?: string }) =>
      request<SquadDetail>('/squads/join', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: { name?: string; emoji?: string; description?: string; privacy?: string; targetXp?: number }) =>
      request<SquadDetail>(`/squads/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id: string) => request<{ ok: boolean }>(`/squads/${id}`, { method: 'DELETE' }),
    leave: (id: string) => request<{ ok: boolean }>(`/squads/${id}/leave`, { method: 'POST' }),
    regenerateInvite: (id: string) =>
      request<{ inviteCode: string }>(`/squads/${id}/regenerate-invite`, { method: 'POST' }),
    transferHost: (id: string, userId: string) =>
      request<SquadDetail>(`/squads/${id}/transfer-host`, {
        method: 'POST',
        body: JSON.stringify({ userId }),
      }),
  },
  challenges: {
    list: () => request<ChallengeSummary[]>('/challenges'),
    get: (id: string) => request<ChallengeSummary>(`/challenges/${id}`),
    create: (body: { subject: string; topicId?: string; questionCount?: number; wagerGems?: number }) =>
      request<ChallengeSummary>('/challenges', { method: 'POST', body: JSON.stringify(body) }),
    accept: (id: string) => request<ChallengeSummary>(`/challenges/${id}/accept`, { method: 'POST' }),
    submit: (id: string, answers: Array<{ questionId: string; chosen?: string | null }>) =>
      request<ChallengeSummary>(`/challenges/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }),
    cancel: (id: string) => request<{ ok: boolean }>(`/challenges/${id}/cancel`, { method: 'POST' }),
  },
  review: {
    get: () => request<ReviewQueueResponse>('/review'),
  },
  gems: {
    spend: (body: { reason: 'hint' | 'reveal' | 'streak_freeze'; refId?: string }) =>
      request<{ reason: string; amount: number; spent: boolean; idempotent: boolean; gems: number; freezes: number }>(
        '/gems/spend',
        { method: 'POST', body: JSON.stringify(body) },
      ),
  },
  progress: {
    get: () => request<ProgressResponse>('/progress'),
  },
  notifications: {
    list: () => request<NotificationsResponse>('/notifications'),
    markRead: (id: string) =>
      request<{ id: string; readAt: string }>(`/notifications/${id}/read`, { method: 'POST' }),
    markAllRead: () =>
      request<{ ok: boolean }>('/notifications/read-all', { method: 'POST' }),
  },
  achievements: {
    list: () => request<AchievementItem[]>('/achievements'),
  },
  leaderboards: {
    get: (params: { scope?: string; period?: string; limit?: number; squadId?: string } = {}) => {
      const query = new URLSearchParams()
      if (params.scope) query.set('scope', params.scope)
      if (params.period) query.set('period', params.period)
      if (params.limit) query.set('limit', String(params.limit))
      if (params.squadId) query.set('squadId', params.squadId)
      const suffix = query.toString() ? `?${query.toString()}` : ''
      return request<LeaderboardResponse>(`/leaderboards${suffix}`)
    },
  },
  referrals: {
    summary: () => request<ReferralSummary>('/referrals'),
    apply: (code: string) =>
      request<{ applied: boolean; alreadyReferred?: boolean; status?: string }>('/referrals/apply', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
  },
  share: {
    record: (body: {
      artifactType: string
      channel?: string
      refCode?: string
      campaign?: string
      metadata?: Record<string, unknown>
    }) =>
      request<{ id: number; createdAt: string }>('/share/events', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },
  analytics: {
    record: (events: Array<{ name: string; properties?: Record<string, unknown> }>) =>
      request<{ accepted: number }>('/analytics/events', {
        method: 'POST',
        body: JSON.stringify({ events }),
      }),
  },
  subscription: {
    get: () => request<SubscriptionResponse>('/subscription'),
    checkout: (planCode: string) =>
      request<CheckoutResponse>('/subscription/checkout', {
        method: 'POST',
        body: JSON.stringify({ planCode }),
      }),
    verify: (reference: string) =>
      request<{ paid: boolean } & Partial<SubscriptionResponse>>('/subscription/verify', {
        method: 'POST',
        body: JSON.stringify({ reference }),
      }),
    cancel: () =>
      request<{ cancelled: boolean; subscriptionExpiresAt?: string | null }>('/subscription/cancel', {
        method: 'POST',
      }),
  },

  parent: {
    status: () => request<ParentStatus>('/parent/status'),
    createInvite: (expiresInDays = 30) =>
      request<ParentInvite>('/parent/invites', {
        method: 'POST',
        body: JSON.stringify({ expiresInDays }),
      }),
    revokeInvite: (id: string) =>
      request<{ ok: boolean }>(`/parent/invites/${id}/revoke`, { method: 'POST' }),
    redeem: (code: string) =>
      request<{ linked: boolean; studentId: string }>('/parent/links/redeem', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
    children: () => request<ParentChild[]>('/parent/children'),
    childDetail: (studentId: string) =>
      request<{ student: ProfileSummary; progress: ProgressResponse }>(
        `/parent/children/${studentId}`,
      ),
    revokeLink: (linkId: string) =>
      request<{ ok: boolean }>(`/parent/links/${linkId}`, { method: 'DELETE' }),
  },
  content: {
    topics: (subject?: string) =>
      request<ContentTopic[]>(`/content/topics${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`),
    topic: (id: string) =>
      request<ContentTopicDetail>(`/content/topics/${encodeURIComponent(id)}`),
    status: () => request<{ edition: string; topics: number; questions: number; checksum: string }>('/content/status'),
    packs: (params: { subject?: string; tier?: string } = {}) => {
      const query = new URLSearchParams()
      if (params.subject) query.set('subject', params.subject)
      if (params.tier) query.set('tier', params.tier)
      const suffix = query.toString() ? `?${query.toString()}` : ''
      return request<ContentPack[]>(`/content/packs${suffix}`)
    },
    pack: (subject: string, tier: string) =>
      request<ContentPack>(`/content/packs/${subject}/${tier}`),
  },

  profiles: {
    get: (username: string) =>
      request<PublicProfileSummary>(`/profiles/${encodeURIComponent(username)}`),
  },

  practice: {
    years: (subject: string) =>
      request<Array<{ year: number; count: number }>>(
        `/practice/years?subject=${encodeURIComponent(subject)}`,
      ),
    questions: (params: { subject: string; topicId?: string; year?: number; count?: number }) => {
      const query = new URLSearchParams({ subject: params.subject })
      if (params.topicId) query.set('topicId', params.topicId)
      if (params.year) query.set('year', String(params.year))
      if (params.count) query.set('count', String(params.count))
      return request<FullQuestion[]>(`/practice/questions?${query.toString()}`)
    },
  },

  admin: {
    metrics: () => request<Record<string, number>>('/admin/metrics'),
    reports: (status?: string) =>
      request<Array<Record<string, unknown>>>(`/admin/reports${status ? `?status=${encodeURIComponent(status)}` : ''}`),
    updateReport: (id: string, body: { status: string; resolutionNote?: string }) =>
      request<Record<string, unknown>>(`/admin/reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    auditLogs: (limit = 100) =>
      request<Array<Record<string, unknown>>>(`/admin/audit-logs?limit=${limit}`),
    fraudFlags: () => request<Array<Record<string, unknown>>>('/admin/fraud-flags'),
    resolveFlag: (id: number) =>
      request<Record<string, unknown>>(`/admin/fraud-flags/${id}/resolve`, { method: 'POST' }),
  },
  institutions: {
    list: () => request<Array<Record<string, unknown>>>('/institutions'),
    create: (name: string) =>
      request<Record<string, unknown>>('/institutions', {
        method: 'POST',
        body: JSON.stringify({ name }),
      }),
    join: (code: string) =>
      request<Record<string, unknown>>('/institutions/join', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
    createInvite: (id: string, role: 'student' | 'teacher') =>
      request<Record<string, unknown>>(`/institutions/${id}/invites`, {
        method: 'POST',
        body: JSON.stringify({ role }),
      }),
    members: (id: string) =>
      request<Array<Record<string, unknown>>>(`/institutions/${id}/members`),
    overview: (id: string) =>
      request<Record<string, unknown>>(`/institutions/${id}/overview`),
    leaderboard: (id: string) =>
      request<Record<string, unknown>>(`/institutions/${id}/leaderboard`),
    leave: (id: string) =>
      request<{ ok: boolean }>(`/institutions/${id}/leave`, { method: 'DELETE' }),
  },

}
