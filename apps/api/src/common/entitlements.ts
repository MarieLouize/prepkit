import { HttpException, HttpStatus } from '@nestjs/common'
import {
  accessibleSubjects,
  canStartMock,
  effectiveQuestionCount,
  getEntitlement,
  subjectAccess,
  type Entitlement,
  type SubjectCode,
} from '@prepkit/shared'
import type { ProfileRow } from './rows'
import { isSubjectCode } from './validation'

export function effectiveSubscriptionTier(profile: ProfileRow): string {
  if (profile.subscription_tier === 'free') return 'free'
  if (profile.subscription_expires_at && Date.parse(profile.subscription_expires_at) <= Date.now()) return 'free'
  return profile.subscription_tier
}

export function isPremiumProfile(profile: ProfileRow): boolean {
  return effectiveSubscriptionTier(profile) !== 'free'
}

export function profileEntitlement(profile: ProfileRow): Entitlement {
  const subjects = profile.subjects.filter(isSubjectCode) as SubjectCode[]
  return getEntitlement(effectiveSubscriptionTier(profile), subjects)
}

export function accessibleSubjectsForProfile(profile: ProfileRow): SubjectCode[] {
  const subjects = profile.subjects.filter(isSubjectCode) as SubjectCode[]
  return accessibleSubjects(effectiveSubscriptionTier(profile), subjects)
}

export function fullAccessSubjectsForProfile(profile: ProfileRow): SubjectCode[] {
  const allowed = accessibleSubjectsForProfile(profile)
  return allowed
}

export function isSubjectPreview(profile: ProfileRow, subject: string): boolean {
  return subjectAccess(effectiveSubscriptionTier(profile), subject) === 'preview'
}

export function canFullyAccess(profile: ProfileRow, subject: string): boolean {
  return subjectAccess(effectiveSubscriptionTier(profile), subject) === 'full'
}

export function canUseMockForSubject(profile: ProfileRow, subject: string): boolean {
  if (canStartMock(effectiveSubscriptionTier(profile), subject)) return true
  return subjectAccess(effectiveSubscriptionTier(profile), subject) === 'preview' && profile.premium_mock_credits > 0
}

export function effectiveCountFor(profile: ProfileRow, subject: string, requested: number): number {
  return effectiveQuestionCount(effectiveSubscriptionTier(profile), subject, requested)
}

export function assertMockAccess(profile: ProfileRow, subject: string): void {
  if (canUseMockForSubject(profile, subject)) return
  const entitlement = profileEntitlement(profile)
  throw new HttpException(
    {
      statusCode: HttpStatus.PAYMENT_REQUIRED,
      code: 'PREMIUM_REQUIRED',
      message: `${subject} mocks are part of PrepKit Premium. English is free on every plan.`,
      subject,
      priceNgn: entitlement.priceNgn,
    },
    HttpStatus.PAYMENT_REQUIRED,
  )
}
