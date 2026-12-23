import { BadRequestException, Inject, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import { NotificationsService } from '../notifications/notifications.service'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow } from '../common/rows'
import { isRecord, requireString } from '../common/validation'
import { randomCode } from '../common/time'

const REWARD_THRESHOLD = 3
const REWARD_MOCK_CREDITS = 2

@Injectable()
export class ReferralsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  private async codeFor(userId: string): Promise<string> {
    const existing = await this.client().from('referral_codes').select('code').eq('user_id', userId).maybeSingle()
    if (existing.error) throw new InternalServerErrorException(existing.error.message)
    if (existing.data) return String((existing.data as Record<string, unknown>).code)
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = randomCode(8)
      const { data, error } = await this.client()
        .from('referral_codes')
        .insert({ user_id: userId, code })
        .select('code')
        .single()
      if (!error && data) return String((data as Record<string, unknown>).code)
      if (error && error.code === '23505') {
        const retry = await this.client().from('referral_codes').select('code').eq('user_id', userId).maybeSingle()
        if (retry.data) return String((retry.data as Record<string, unknown>).code)
      }
    }
    throw new InternalServerErrorException('Could not create referral code')
  }

  async summary(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const code = await this.codeFor(profile.id)
    const { data, error } = await this.client()
      .from('referrals')
      .select('id, referred_user_id, status, created_at, rewarded_at')
      .eq('referrer_id', profile.id)
      .order('created_at', { ascending: false })
    if (error) throw new InternalServerErrorException(error.message)
    const rows = (data ?? []) as Array<Record<string, unknown>>
    const verified = rows.filter((row) => row.status === 'verified' || row.status === 'rewarded').length
    const rewarded = rows.filter((row) => row.status === 'rewarded').length
    const nextMilestone = (Math.floor(verified / REWARD_THRESHOLD) + 1) * REWARD_THRESHOLD
    const referredIds = rows.map((row) => String(row.referred_user_id))
    const profiles = referredIds.length > 0
      ? (await this.client().from('profiles').select('id, name').in('id', referredIds)).data ?? []
      : []
    const names = new Map((profiles as Array<{ id: string; name: string }>).map((row) => [row.id, row.name]))
    return {
      code,
      verifiedCount: verified,
      rewardedMilestones: rewarded,
      nextMilestone,
      remaining: Math.max(0, nextMilestone - verified),
      rewardPerMilestone: { premiumMockCredits: REWARD_MOCK_CREDITS, requiredInvites: REWARD_THRESHOLD },
      premiumMockCredits: profile.premium_mock_credits,
      invites: rows.map((row) => ({
        id: row.id,
        name: names.get(String(row.referred_user_id)) || 'Candidate',
        status: row.status,
        createdAt: row.created_at,
        rewardedAt: row.rewarded_at,
      })),
    }
  }

  async apply(user: AuthUser, body: unknown) {
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const profile = await this.content.ensureProfile(user)
    const code = requireString(body.code, 'code', 4, 20).toUpperCase()
    const { data: referralCode, error: codeError } = await this.client()
      .from('referral_codes')
      .select('user_id')
      .eq('code', code)
      .maybeSingle()
    if (codeError) throw new InternalServerErrorException(codeError.message)
    if (!referralCode) throw new NotFoundException('Invalid referral code')
    const referrerId = String((referralCode as Record<string, unknown>).user_id)
    if (referrerId === profile.id) throw new BadRequestException('You cannot refer yourself')
    const existing = await this.client()
      .from('referrals')
      .select('id, referrer_id, status')
      .eq('referred_user_id', profile.id)
      .maybeSingle()
    if (existing.error) throw new InternalServerErrorException(existing.error.message)
    if (existing.data) {
      return { applied: false, alreadyReferred: true, status: (existing.data as Record<string, unknown>).status }
    }
    const { error: insertError } = await this.client()
      .from('referrals')
      .insert({ referrer_id: referrerId, referred_user_id: profile.id, code, status: 'verified' })
    if (insertError) {
      if (insertError.code === '23505') return { applied: false, alreadyReferred: true }
      throw new InternalServerErrorException(insertError.message)
    }
    const { count } = await this.client()
      .from('referrals')
      .select('id', { count: 'exact', head: true })
      .eq('referrer_id', referrerId)
      .in('status', ['verified', 'rewarded'])
    const verifiedCount = count ?? 0
    if (verifiedCount > 0 && verifiedCount % REWARD_THRESHOLD === 0) {
      const { data: referrer } = await this.client()
        .from('profiles')
        .select('*')
        .eq('id', referrerId)
        .maybeSingle()
      if (referrer) {
        const row = referrer as ProfileRow
        await this.client()
          .from('profiles')
          .update({ premium_mock_credits: row.premium_mock_credits + REWARD_MOCK_CREDITS })
          .eq('id', referrerId)
        await this.client()
          .from('referrals')
          .update({ status: 'rewarded', rewarded_at: new Date().toISOString() })
          .eq('referrer_id', referrerId)
          .eq('status', 'verified')
        await this.notifications.create(
          referrerId,
          'referral',
          'Referral reward unlocked',
          `You earned ${REWARD_MOCK_CREDITS} premium mock credits for inviting ${REWARD_THRESHOLD} friends.`,
          { milestone: verifiedCount, credits: REWARD_MOCK_CREDITS },
        )
      }
    }
    return { applied: true, verifiedCount, nextMilestone: (Math.floor(verifiedCount / 3) + 1) * 3 }
  }
}
