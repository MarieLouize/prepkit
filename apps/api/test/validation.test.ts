import test from 'node:test'
import assert from 'node:assert/strict'
import {
  lagosDateKey,
  lagosMonthStartIso,
  normalizeChoice,
  normalizeTimestamp,
  requireInt,
  requireString,
  isAttemptMode,
  isSubjectCode,
} from '../src/common/validation'
import {
  assertMockAccess,
  canFullyAccess,
  isSubjectPreview,
  profileEntitlement,
} from '../src/common/entitlements'
import type { ProfileRow } from '../src/common/rows'

const baseProfile = {
  id: '00000000-0000-0000-0000-000000000000',
  email: 'test@example.com',
  name: 'Test',
  exam_year: 2027,
  state: 'Lagos',
  target_course: 'Medicine',
  target_score: 300,
  daily_goal: '20 questions',
  daily_goal_questions: 20,
  subjects: ['ENG', 'BIO', 'CHE', 'PHY'],
  setup_complete: true,
  xp: 0,
  gems: 0,
  streak: 0,
  longest_streak: 0,
  freezes: 0,
  last_active_date: null,
  readiness: 0,
  subscription_tier: 'free',
  subscription_expires_at: null,
  cancel_at_period_end: false,
  premium_mock_credits: 0,
  role: 'student',
  school: '',
  is_admin: false,
  timezone: 'Africa/Lagos',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
} satisfies ProfileRow

test('validation helpers reject bad input', () => {
  assert.equal(requireString('  Tobi  ', 'name'), 'Tobi')
  assert.throws(() => requireString('', 'name'))
  assert.equal(requireInt('2027', 'year', 2026, 2035), 2027)
  assert.throws(() => requireInt(1.5, 'year', 2026, 2035))
  assert.equal(normalizeChoice(' c '), 'C')
  assert.equal(normalizeChoice(null), null)
  assert.throws(() => normalizeChoice('F'))
  assert.equal(normalizeTimestamp(0), '1970-01-01T00:00:00.000Z')
  assert.throws(() => normalizeTimestamp('not-a-date'))
  assert.equal(isSubjectCode('BIO'), true)
  assert.equal(isSubjectCode('XYZ'), false)
  assert.equal(isAttemptMode('mock'), true)
  assert.equal(isAttemptMode('nope'), false)
  assert.match(lagosDateKey('2026-12-31T23:30:00Z'), /^2027-01-01$/)
  assert.match(lagosMonthStartIso(), /^\d{4}-\d{2}-01T00:00:00\+01:00$/)
})

test('free tier is English-only full access and previews other subjects', () => {
  const freeProfile = { ...baseProfile, subscription_tier: 'free' }
  const premiumProfile = { ...baseProfile, subscription_tier: 'premium' }
  assert.equal(profileEntitlement(freeProfile).priceNgn, 3000)
  assert.equal(profileEntitlement(freeProfile).isPremium, false)
  assert.deepEqual(profileEntitlement(freeProfile).fullAccessSubjects, ['ENG'])
  assert.equal(canFullyAccess(freeProfile, 'ENG'), true)
  assert.equal(canFullyAccess(freeProfile, 'BIO'), false)
  assert.equal(isSubjectPreview(freeProfile, 'ENG'), false)
  assert.equal(isSubjectPreview(freeProfile, 'BIO'), true)
  assert.doesNotThrow(() => assertMockAccess(freeProfile, 'ENG'))
  assert.throws(() => assertMockAccess(freeProfile, 'BIO'), (error: unknown) => {
    const err = error as { getStatus?: () => number; getResponse?: () => unknown }
    return err.getStatus?.() === 402 && Boolean(err.getResponse)
  })
  assert.doesNotThrow(() => assertMockAccess(premiumProfile, 'BIO'))
  assert.equal(profileEntitlement(premiumProfile).fullAccessSubjects, 'all')
})
