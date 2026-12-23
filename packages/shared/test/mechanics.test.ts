import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MECHANICS,
  accessibleSubjects,
  advanceStreak,
  allowedGemSpend,
  canFullyAccessSubject,
  canStartMock,
  computeReadiness,
  computeTopicMastery,
  effectiveQuestionCount,
  getEntitlement,
  levelForXp,
  levelProgress,
  predictScore,
  reviewSrs,
  subjectAccess,
  xpForAttempt,
  xpForLevel,
} from '../src/mechanics'

test('xp level curve', () => {
  assert.equal(xpForLevel(1), 0)
  assert.equal(xpForLevel(2), 100)
  assert.equal(xpForLevel(3), 400)
  assert.equal(levelForXp(0), 1)
  assert.equal(levelForXp(99), 1)
  assert.equal(levelForXp(100), 2)
  assert.equal(levelForXp(399), 2)
  assert.equal(levelForXp(400), 3)
  assert.deepEqual(levelProgress(150), { level: 2, currentXp: 50, nextLevelXp: 400, progressPct: 17 })
})

test('xp by attempt mode', () => {
  assert.equal(xpForAttempt('drill', true), 10)
  assert.equal(xpForAttempt('checkpoint', true), 10)
  assert.equal(xpForAttempt('review', true), 10)
  assert.equal(xpForAttempt('srs', true), 10)
  assert.equal(xpForAttempt('mock', true), 2)
  assert.equal(xpForAttempt('diagnostic', true), 2)
  assert.equal(xpForAttempt('daily', true), 0)
  assert.equal(xpForAttempt('drill', false), 0)
})

test('mastery uses the last 20 attempts', () => {
  assert.equal(computeTopicMastery([]).state, 'not_started')
  assert.equal(computeTopicMastery([{ correct: true }]).state, 'learning')
  assert.equal(computeTopicMastery(Array.from({ length: 4 }, () => ({ correct: true }))).state, 'learning')
  const practicing = computeTopicMastery(Array.from({ length: 5 }, (_, i) => ({ correct: i < 3 })))
  assert.equal(practicing.state, 'practicing')
  assert.equal(practicing.accuracy, 60)
  const mastered = computeTopicMastery(Array.from({ length: 10 }, (_, i) => ({ correct: i < 8 })))
  assert.equal(mastered.state, 'mastered')
  assert.equal(mastered.accuracy, 80)
  const recentBad = computeTopicMastery([
    ...Array.from({ length: 10 }, () => ({ correct: true })),
    ...Array.from({ length: 10 }, () => ({ correct: false })),
  ])
  assert.equal(recentBad.attempts, 20)
  assert.equal(recentBad.state, 'practicing')
})

test('streak advances, freezes gaps, and rewards milestones', () => {
  let current = { streak: 6, longestStreak: 6, freezes: 0, lastActiveDate: '2026-12-10' }
  const first = advanceStreak(current, '2026-12-11')
  assert.equal(first.state.streak, 7)
  assert.equal(first.state.freezes, 1)
  assert.equal(first.events.gemsEarned, MECHANICS.gems.streakMilestone)
  assert.deepEqual(first.events.milestones, [7])
  current = first.state

  const gapWithFreeze = advanceStreak(current, '2026-12-13')
  assert.equal(gapWithFreeze.state.streak, 8)
  assert.equal(gapWithFreeze.state.freezes, 0)
  assert.equal(gapWithFreeze.events.freezesUsed, 1)

  const gapNoFreeze = advanceStreak(gapWithFreeze.state, '2026-12-16')
  assert.equal(gapNoFreeze.state.streak, 1)
  assert.equal(gapNoFreeze.events.freezesUsed, 0)

  const lateBackfill = advanceStreak(gapNoFreeze.state, '2026-12-14')
  assert.equal(lateBackfill.state.streak, 1)
})

test('srs lite follows miss and interval rules', () => {
  const missed = reviewSrs(null, false, 1000)
  assert.equal(missed.intervalDays, 1)
  assert.equal(missed.lapses, 1)
  assert.equal(missed.ease, 2.35)
  assert.equal(missed.dueAt, 1000 + 86400000)

  let card = null
  card = reviewSrs(card, true, 0)
  assert.equal(card.intervalDays, 1)
  card = reviewSrs(card, true, 0)
  assert.equal(card.intervalDays, 3)
  card = reviewSrs(card, true, 0)
  assert.equal(card.intervalDays, 7)
  card = reviewSrs(card, true, 0)
  assert.equal(card.intervalDays, 16)
  card = reviewSrs(card, true, 0)
  assert.equal(card.intervalDays, 45)
})

test('readiness weights mastery, consistency, and decay', () => {
  const today = '2026-12-18'
  const activeDates = Array.from({ length: 10 }, (_, i) => `2026-12-${String(9 + i).padStart(2, '0')}`)
  const topics = [
    { topicId: 'a', subject: 'BIO' as const, weight: 60, attempts: 10, correct: 8, accuracy: 80 },
    { topicId: 'b', subject: 'BIO' as const, weight: 40, attempts: 10, correct: 4, accuracy: 40 },
  ]
  const fresh = computeReadiness({ subjects: ['BIO'], topics, activeDates, today })
  assert.equal(fresh.weightedMastery, 64)
  assert.equal(fresh.consistency, 1)
  assert.equal(fresh.decay, 1)
  assert.equal(fresh.score, 64)

  const stale = computeReadiness({
    subjects: ['BIO'],
    topics,
    activeDates: ['2026-12-01'],
    today,
  })
  assert.ok(stale.consistency < fresh.consistency)
  assert.ok(stale.decay < 1)
  assert.ok(stale.score < 64)
})

test('score prediction and gem rules', () => {
  const mid = predictScore(12, 24)
  assert.equal(mid.percentage, 50)
  assert.equal(mid.percentile, 50)
  assert.equal(mid.predicted, 50)
  assert.equal(mid.low, 44)
  assert.equal(mid.high, 56)

  assert.equal(allowedGemSpend('hint'), 5)
  assert.equal(allowedGemSpend('reveal'), 15)
  assert.equal(allowedGemSpend('streak_freeze'), 20)
  assert.equal(allowedGemSpend('unknown'), null)
})

test('free tier keeps English fully free and previews other subjects', () => {
  const free = getEntitlement('free')
  assert.equal(free.tier, 'free')
  assert.equal(free.isPremium, false)
  assert.equal(free.priceNgn, 3000)
  assert.equal(free.freeSubject, 'ENG')
  assert.deepEqual(free.fullAccessSubjects, ['ENG'])
  assert.equal(free.previewQuestionLimit, 5)

  assert.equal(subjectAccess('free', 'ENG'), 'full')
  assert.equal(subjectAccess('free', 'BIO'), 'preview')
  assert.equal(subjectAccess('premium', 'BIO'), 'full')
  assert.equal(canFullyAccessSubject('free', 'ENG'), true)
  assert.equal(canFullyAccessSubject('free', 'BIO'), false)
  assert.equal(canStartMock('free', 'ENG'), true)
  assert.equal(canStartMock('free', 'BIO'), false)
  assert.equal(canStartMock('premium', 'BIO'), true)
  assert.equal(effectiveQuestionCount('free', 'ENG', 24), 24)
  assert.equal(effectiveQuestionCount('free', 'BIO', 24), 5)
  assert.equal(effectiveQuestionCount('premium', 'BIO', 24), 24)
  assert.deepEqual(accessibleSubjects('free', ['ENG', 'BIO', 'CHE', 'PHY']), ['ENG'])
  assert.deepEqual(accessibleSubjects('premium', ['ENG', 'BIO', 'CHE', 'PHY']), ['ENG', 'BIO', 'CHE', 'PHY'])
  assert.equal(MECHANICS.freemium.premiumPriceNgn, 3000)
})
