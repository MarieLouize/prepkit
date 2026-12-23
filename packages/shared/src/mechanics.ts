import type { AttemptMode } from './profile'
import type { SubjectCode } from './question'
import type { MasteryState } from './marks-map'

export const MECHANICS = {
  xp: {
    correctDrill: 10,
    correctCheckpoint: 10,
    correctReview: 10,
    correctSrs: 10,
    correctMock: 2,
    correctDiagnostic: 2,
    dailyComplete: 30,
    dailyGoalBonus: 20,
  },
  gems: {
    dailyComplete: 2,
    mockComplete: 5,
    streakMilestone: 10,
    streakMilestoneDays: 7,
    streakFreezeCost: 20,
    referralVerified: 10,
    hintCost: 5,
    revealCost: 15,
  },
  mastery: {
    window: 20,
    practicingMinAttempts: 5,
    practicingMinAccuracy: 50,
    masteredMinAttempts: 10,
    masteredMinAccuracy: 80,
  },
  srs: {
    initialEase: 2.5,
    minEase: 1.3,
    maxEase: 2.8,
    easeStep: 0.15,
    intervals: [1, 3, 7, 16] as const,
    firstMissDays: 1,
  },
  readiness: {
    decayStartDays: 3,
    decayPerDay: 0.02,
    minDecay: 0.7,
    consistencyWindowDays: 14,
    consistencyTargetDays: 10,
    consistencyFloor: 0.5,
  },
  freemium: {
    premiumPriceNgn: 3000,
    freeSubject: 'ENG' as SubjectCode,
    previewQuestionLimit: 5,
    previewMockAllowed: false,
  },
  session: {
    diagnosticCount: 24,
    mockCounts: { ENG: 60, default: 40 } as Record<SubjectCode, number> & { default: number },
    mockMinutesPerSubject: 30,
    dailyChallengeCount: 10,
  },
} as const

export interface MasterySummary {
  attempts: number
  correct: number
  accuracy: number
  state: MasteryState
}

export interface StreakState {
  streak: number
  longestStreak: number
  freezes: number
  lastActiveDate?: string | null
}

export interface StreakEvents {
  freezesUsed: number
  freezesEarned: number
  gemsEarned: number
  milestones: number[]
}

export interface SrsState {
  ease: number
  intervalDays: number
  reps: number
  lapses: number
  dueAt: number
}

export interface ReadinessTopic {
  topicId: string
  subject: SubjectCode
  weight: number
  attempts: number
  correct: number
  accuracy: number
  lastSeenAt?: number
}

export interface ReadinessInput {
  subjects: SubjectCode[]
  topics: ReadinessTopic[]
  activeDates: string[]
  today: string
}

export interface ReadinessResult {
  score: number
  weightedMastery: number
  consistency: number
  decay: number
  activeDaysLast14: number
  daysInactive: number
}

export interface PredictedScore {
  percentage: number
  predicted: number
  low: number
  high: number
  percentile: number
  topPercent: number
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export function xpForLevel(level: number): number {
  const l = Math.max(1, Math.floor(level))
  return 100 * (l - 1) ** 2
}

export function levelForXp(xp: number): number {
  const safe = Math.max(0, xp)
  return Math.floor(Math.sqrt(safe / 100)) + 1
}

export function levelProgress(xp: number): { level: number; currentXp: number; nextLevelXp: number; progressPct: number } {
  const level = levelForXp(xp)
  const currentXp = xpForLevel(level)
  const nextLevelXp = xpForLevel(level + 1)
  const span = Math.max(1, nextLevelXp - currentXp)
  return {
    level,
    currentXp: Math.max(0, xp - currentXp),
    nextLevelXp,
    progressPct: Math.round(clamp((xp - currentXp) / span, 0, 1) * 100),
  }
}

export function xpForAttempt(mode: AttemptMode, correct: boolean): number {
  if (!correct) return 0
  switch (mode) {
    case 'drill':
    case 'checkpoint':
    case 'review':
    case 'srs':
      return MECHANICS.xp.correctDrill
    case 'mock':
      return MECHANICS.xp.correctMock
    case 'diagnostic':
      return MECHANICS.xp.correctDiagnostic
    case 'daily':
      return 0
    default:
      return 0
  }
}

export function computeTopicMastery(attempts: Array<{ correct: boolean }>): MasterySummary {
  const window = attempts.slice(-MECHANICS.mastery.window)
  const total = window.length
  const correct = window.reduce((sum, item) => sum + (item.correct ? 1 : 0), 0)
  const accuracy = total > 0 ? Math.round((correct / total) * 10000) / 100 : 0
  let state: MasteryState = 'not_started'
  if (total >= MECHANICS.mastery.masteredMinAttempts && accuracy >= MECHANICS.mastery.masteredMinAccuracy) {
    state = 'mastered'
  } else if (total >= MECHANICS.mastery.practicingMinAttempts && accuracy >= MECHANICS.mastery.practicingMinAccuracy) {
    state = 'practicing'
  } else if (total > 0) {
    state = 'learning'
  }
  return { attempts: total, correct, accuracy, state }
}

export function lagosDateKey(input: number | Date | string = Date.now()): string {
  const ms = typeof input === 'number' ? input : input instanceof Date ? input.getTime() : Date.parse(input)
  return new Date(ms + 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function daysBetweenDates(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.round((b - a) / 86400000)
}

export function advanceStreak(
  state: StreakState,
  activityDate: string,
): { state: StreakState; events: StreakEvents } {
  const events: StreakEvents = { freezesUsed: 0, freezesEarned: 0, gemsEarned: 0, milestones: [] }
  const last = state.lastActiveDate ?? null
  if (last && activityDate <= last) {
    return { state: { ...state }, events }
  }
  let streak = state.streak
  let freezes = state.freezes
  if (!last) {
    streak = 1
  } else {
    const gap = daysBetweenDates(last, activityDate)
    if (gap === 1) {
      streak = streak + 1
    } else {
      const missed = Math.max(0, gap - 1)
      if (freezes >= missed) {
        freezes -= missed
        events.freezesUsed = missed
        streak = streak + 1
      } else {
        streak = 1
      }
    }
  }
  const oldMilestone = Math.floor(state.streak / MECHANICS.gems.streakMilestoneDays)
  const newMilestone = Math.floor(streak / MECHANICS.gems.streakMilestoneDays)
  for (let m = oldMilestone + 1; m <= newMilestone; m += 1) {
    events.milestones.push(m * MECHANICS.gems.streakMilestoneDays)
  }
  if (events.milestones.length > 0) {
    events.freezesEarned = events.milestones.length
    events.gemsEarned = events.milestones.length * MECHANICS.gems.streakMilestone
    freezes += events.freezesEarned
  }
  return {
    state: {
      streak,
      longestStreak: Math.max(state.longestStreak, streak),
      freezes,
      lastActiveDate: activityDate,
    },
    events,
  }
}

export function reviewSrs(
  previous: SrsState | null | undefined,
  correct: boolean,
  reviewedAt: number = Date.now(),
): SrsState {
  const base: SrsState = previous ?? {
    ease: MECHANICS.srs.initialEase,
    intervalDays: 0,
    reps: 0,
    lapses: 0,
    dueAt: reviewedAt,
  }
  if (!correct) {
    return {
      ease: Math.max(MECHANICS.srs.minEase, Math.round((base.ease - MECHANICS.srs.easeStep) * 100) / 100),
      intervalDays: MECHANICS.srs.firstMissDays,
      reps: 0,
      lapses: base.lapses + 1,
      dueAt: reviewedAt + MECHANICS.srs.firstMissDays * 86400000,
    }
  }
  const reps = base.reps + 1
  const intervalDays = reps <= MECHANICS.srs.intervals.length
    ? MECHANICS.srs.intervals[reps - 1]!
    : Math.max(1, Math.round(base.intervalDays * base.ease))
  const ease = Math.min(MECHANICS.srs.maxEase, Math.round((base.ease + MECHANICS.srs.easeStep) * 100) / 100)
  return {
    ease,
    intervalDays,
    reps,
    lapses: base.lapses,
    dueAt: reviewedAt + intervalDays * 86400000,
  }
}

export function computeReadiness(input: ReadinessInput): ReadinessResult {
  const subjectSet = new Set(input.subjects)
  const topics = input.topics.filter((topic) => subjectSet.has(topic.subject) && topic.weight > 0)
  const totalWeight = topics.reduce((sum, topic) => sum + topic.weight, 0)
  const weightedMastery = totalWeight > 0
    ? topics.reduce((sum, topic) => {
        const accuracy = topic.attempts > 0 ? clamp(topic.accuracy, 0, 100) : 0
        return sum + topic.weight * accuracy
      }, 0) / totalWeight
    : 0

  const { consistencyWindowDays, consistencyTargetDays, consistencyFloor, decayStartDays, decayPerDay, minDecay } = MECHANICS.readiness
  const windowStart = shiftDate(input.today, -(consistencyWindowDays - 1))
  const active = new Set(input.activeDates.filter((date) => date >= windowStart && date <= input.today))
  const activeDaysLast14 = active.size
  const consistency = clamp(
    consistencyFloor + (1 - consistencyFloor) * (activeDaysLast14 / consistencyTargetDays),
    consistencyFloor,
    1,
  )
  const lastActive = input.activeDates.length > 0
    ? [...input.activeDates].sort().at(-1)!
    : null
  const daysInactive = lastActive ? Math.max(0, daysBetweenDates(lastActive, input.today)) : decayStartDays + 1
  const decay = daysInactive > decayStartDays
    ? Math.max(minDecay, 1 - decayPerDay * (daysInactive - decayStartDays))
    : 1
  const score = clamp(weightedMastery * consistency * decay, 0, 100)
  return {
    score: Math.round(score * 100) / 100,
    weightedMastery: Math.round(weightedMastery * 100) / 100,
    consistency: Math.round(consistency * 1000) / 1000,
    decay: Math.round(decay * 1000) / 1000,
    activeDaysLast14,
    daysInactive,
  }
}

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z))
  const d = 0.3989423 * Math.exp((-z * z) / 2)
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return z > 0 ? 1 - p : p
}

export function predictScore(correct: number, total: number): PredictedScore {
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0
  const cdf = normalCdf((pct - 50) / 18)
  const percentile = Math.round(cdf * 100)
  const topPercent = clamp(Math.round((1 - cdf) * 100), 1, 99)
  return {
    percentage: pct,
    predicted: pct,
    low: clamp(pct - 6, 0, 100),
    high: clamp(pct + 6, 0, 100),
    percentile,
    topPercent,
  }
}

export function allowedGemSpend(reason: string): number | null {
  switch (reason) {
    case 'hint':
      return MECHANICS.gems.hintCost
    case 'reveal':
      return MECHANICS.gems.revealCost
    case 'streak_freeze':
      return MECHANICS.gems.streakFreezeCost
    default:
      return null
  }
}

export type EntitlementTier = 'free' | 'premium'

export interface Entitlement {
  tier: EntitlementTier
  isPremium: boolean
  priceNgn: number
  freeSubject: SubjectCode
  fullAccessSubjects: 'all' | SubjectCode[]
  previewQuestionLimit: number
  previewMockAllowed: boolean
}

export interface EntitlementInput {
  tier: string
  subjects: SubjectCode[]
}

export function normalizeTier(tier: string): EntitlementTier {
  return tier === 'free' ? 'free' : 'premium'
}

export function getEntitlement(tier: string, subjects: SubjectCode[] = ['ENG']): Entitlement {
  const normalized = normalizeTier(tier)
  const isPremium = normalized === 'premium'
  return {
    tier: normalized,
    isPremium,
    priceNgn: MECHANICS.freemium.premiumPriceNgn,
    freeSubject: MECHANICS.freemium.freeSubject,
    fullAccessSubjects: isPremium ? 'all' : [MECHANICS.freemium.freeSubject],
    previewQuestionLimit: MECHANICS.freemium.previewQuestionLimit,
    previewMockAllowed: MECHANICS.freemium.previewMockAllowed,
  }
}

export function subjectAccess(tier: string, subject: SubjectCode | string): 'full' | 'preview' {
  if (normalizeTier(tier) === 'premium') return 'full'
  return subject === MECHANICS.freemium.freeSubject ? 'full' : 'preview'
}

export function canFullyAccessSubject(tier: string, subject: SubjectCode | string): boolean {
  return subjectAccess(tier, subject) === 'full'
}

export function accessibleSubjects(tier: string, subjects: SubjectCode[]): SubjectCode[] {
  if (normalizeTier(tier) === 'premium') return [...subjects]
  return [MECHANICS.freemium.freeSubject]
}

export function effectiveQuestionCount(tier: string, subject: SubjectCode | string, requested: number): number {
  if (subjectAccess(tier, subject) === 'full') return requested
  return Math.min(requested, MECHANICS.freemium.previewQuestionLimit)
}

export function canStartMock(tier: string, subject: SubjectCode | string): boolean {
  if (subjectAccess(tier, subject) === 'full') return true
  return MECHANICS.freemium.previewMockAllowed
}
