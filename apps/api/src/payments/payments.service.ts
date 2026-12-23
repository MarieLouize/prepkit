import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import { NotificationsService } from '../notifications/notifications.service'
import { getConfig } from '../config'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow } from '../common/rows'
import { profileEntitlement } from '../common/entitlements'
import { isRecord, optionalString, requireString } from '../common/validation'

interface PaystackTransactionData {
  reference?: string
  status?: string
  amount?: number
  channel?: string
  metadata?: Record<string, unknown>
}

interface PaystackResponse {
  status?: boolean
  message?: string
  data?: PaystackTransactionData & { authorization_url?: string; access_code?: string }
}

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  private paystackSecret(): string {
    const secret = getConfig().paystackSecretKey
    if (!secret) throw new ServiceUnavailableException('Payments are not configured yet')
    return secret
  }

  private async paystackRequest<T>(path: string, init?: RequestInit): Promise<T> {
    const secret = this.paystackSecret()
    const baseUrl = getConfig().paystackBaseUrl
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    })
    const body = (await response.json().catch(() => ({}))) as T & { status?: boolean; message?: string }
    if (!response.ok || body.status === false) {
      throw new BadRequestException(body.message || 'Paystack request failed')
    }
    return body
  }

  async getSubscription(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const [plansResult, subscriptionsResult, transactionsResult] = await Promise.all([
      this.client().from('plans').select('*').eq('active', true).order('price_kobo', { ascending: true }),
      this.client()
        .from('subscriptions')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1),
      this.client()
        .from('payment_transactions')
        .select('reference, plan_code, amount_kobo, status, channel, created_at, paid_at')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(10),
    ])
    for (const result of [plansResult, subscriptionsResult, transactionsResult]) {
      if (result.error) throw new InternalServerErrorException(result.error.message)
    }
    const entitlement = profileEntitlement(profile)
    return {
      tier: entitlement.tier,
      isPremium: entitlement.isPremium,
      priceNgn: entitlement.priceNgn,
      subscriptionExpiresAt: profile.subscription_expires_at,
      cancelAtPeriodEnd: profile.cancel_at_period_end,
      plans: ((plansResult.data ?? []) as Array<Record<string, unknown>>).map((plan) => ({
        code: plan.code,
        name: plan.name,
        priceKobo: plan.price_kobo,
        priceNgn: Number(plan.price_kobo) / 100,
        durationDays: plan.duration_days,
      })),
      subscription: ((subscriptionsResult.data ?? []) as Array<Record<string, unknown>>)[0] ?? null,
      transactions: transactionsResult.data ?? [],
    }
  }

  async checkout(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    const secret = this.paystackSecret()
    void secret
    const input = isRecord(body) ? body : {}
    const planCode = optionalString(input.planCode, 'planCode', 40) || 'monthly'
    const { data: plan, error: planError } = await this.client()
      .from('plans')
      .select('*')
      .eq('code', planCode)
      .eq('active', true)
      .maybeSingle()
    if (planError) throw new InternalServerErrorException(planError.message)
    if (!plan) throw new BadRequestException('Unknown plan')
    if (!profile.email) throw new BadRequestException('Add an email address to your account before upgrading')
    const planRow = plan as Record<string, unknown>
    const reference = `PK-${profile.id.slice(0, 8)}-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`
    const config = getConfig()
    const response = await this.paystackRequest<PaystackResponse>('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: profile.email,
        amount: Number(planRow.price_kobo),
        reference,
        callback_url: config.frontendUrl ? `${config.frontendUrl}/subscription/callback` : undefined,
        channels: ['bank_transfer', 'ussd', 'mobile_money', 'card', 'bank'],
        metadata: { user_id: profile.id, plan_code: planCode },
      }),
    })
    const data = response.data
    if (!data?.authorization_url || !data.reference) {
      throw new InternalServerErrorException('Paystack did not return an authorization URL')
    }
    const { error } = await this.client().from('payment_transactions').insert({
      user_id: profile.id,
      reference: data.reference,
      provider: 'paystack',
      plan_code: planCode,
      amount_kobo: Number(planRow.price_kobo),
      status: 'pending',
      authorization_url: data.authorization_url,
      access_code: data.access_code ?? null,
      metadata: { user_id: profile.id, plan_code: planCode },
    })
    if (error) throw new InternalServerErrorException(error.message)
    return {
      reference: data.reference,
      authorizationUrl: data.authorization_url,
      accessCode: data.access_code ?? null,
      amountKobo: Number(planRow.price_kobo),
      amountNgn: Number(planRow.price_kobo) / 100,
      planCode,
    }
  }

  async verify(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const reference = requireString(body.reference, 'reference', 4, 120)
    const { data: transaction, error } = await this.client()
      .from('payment_transactions')
      .select('*')
      .eq('reference', reference)
      .eq('user_id', profile.id)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!transaction) throw new NotFoundException('Transaction not found')
    const txn = transaction as Record<string, unknown>
    if (txn.status === 'success') {
      return { paid: true, ...(await this.getSubscription(user)) }
    }
    const response = await this.paystackRequest<PaystackResponse>(`/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
    })
    const data = response.data
    if (!data) throw new InternalServerErrorException('Could not verify transaction')
    if (data.status === 'success' && Number(data.amount ?? 0) >= Number(txn.amount_kobo)) {
      await this.fulfill(reference, data)
      return { paid: true, ...(await this.getSubscription(user)) }
    }
    await this.client()
      .from('payment_transactions')
      .update({ status: data.status === 'abandoned' ? 'abandoned' : data.status === 'failed' ? 'failed' : 'pending' })
      .eq('reference', reference)
    return { paid: false, status: data.status ?? 'pending' }
  }

  verifyWebhookSignature(rawBody: Buffer, signature: string | undefined): void {
    const secret = this.paystackSecret()
    if (!signature) throw new UnauthorizedException('Missing webhook signature')
    const expected = createHmac('sha512', secret).update(rawBody).digest('hex')
    const actual = Buffer.from(signature, 'utf8')
    const expectedBuf = Buffer.from(expected, 'utf8')
    if (actual.length !== expectedBuf.length || !timingSafeEqual(actual, expectedBuf)) {
      throw new UnauthorizedException('Invalid webhook signature')
    }
  }

  async handleWebhook(rawBody: Buffer, signature: string | undefined) {
    this.verifyWebhookSignature(rawBody, signature)
    let event: Record<string, unknown>
    try {
      event = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>
    } catch {
      throw new BadRequestException('Invalid webhook payload')
    }
    if (event.event === 'charge.success' && isRecord(event.data)) {
      const data = event.data as PaystackTransactionData
      if (data.reference) await this.fulfill(data.reference, data)
    }
    return { received: true }
  }

  async fulfill(reference: string, providerData?: PaystackTransactionData) {
    const { data: transaction, error } = await this.client()
      .from('payment_transactions')
      .select('*')
      .eq('reference', reference)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!transaction) throw new NotFoundException('Transaction not found')
    const txn = transaction as Record<string, unknown>
    if (txn.status === 'success') return { ok: true, idempotent: true }
    const data = providerData ?? (await this.paystackRequest<PaystackResponse>(`/transaction/verify/${encodeURIComponent(reference)}`, { method: 'GET' })).data
    if (!data || data.status !== 'success' || Number(data.amount ?? 0) < Number(txn.amount_kobo)) {
      return { ok: false, status: data?.status ?? 'pending' }
    }
    const profileId = String(txn.user_id)
    const { data: profileData, error: profileError } = await this.client()
      .from('profiles')
      .select('*')
      .eq('id', profileId)
      .maybeSingle()
    if (profileError) throw new InternalServerErrorException(profileError.message)
    if (!profileData) throw new NotFoundException('Profile not found')
    const profile = profileData as ProfileRow
    const { data: planData } = await this.client().from('plans').select('*').eq('code', txn.plan_code).maybeSingle()
    const durationDays = Number((planData as Record<string, unknown> | null)?.duration_days ?? 30)
    const now = new Date()
    const existingExpiry = profile.subscription_expires_at ? Date.parse(profile.subscription_expires_at) : 0
    const baseMs = existingExpiry > now.getTime() ? existingExpiry : now.getTime()
    const expiresAt = new Date(baseMs + durationDays * 86400000).toISOString()
    const nowIso = now.toISOString()
    await this.client()
      .from('payment_transactions')
      .update({
        status: 'success',
        paid_at: nowIso,
        channel: data.channel ?? null,
        metadata: { ...(txn.metadata as Record<string, unknown> | null ?? {}), provider_channel: data.channel ?? null },
      })
      .eq('reference', reference)
    await this.client()
      .from('profiles')
      .update({
        subscription_tier: 'premium',
        subscription_expires_at: expiresAt,
        cancel_at_period_end: false,
        updated_at: nowIso,
      })
      .eq('id', profileId)
    await this.client().from('subscriptions').insert({
      user_id: profileId,
      plan_code: txn.plan_code,
      status: 'active',
      started_at: nowIso,
      current_period_end: expiresAt,
      cancel_at_period_end: false,
      provider_reference: reference,
    })
    await this.notifications.create(
      profileId,
      'subscription',
      'PrepKit Premium activated',
      `Your Premium access is active until ${expiresAt.slice(0, 10)}.`,
      { planCode: txn.plan_code, expiresAt, reference },
    )
    return { ok: true, subscriptionExpiresAt: expiresAt }
  }

  async cancel(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    if (profileEntitlement(profile).tier !== 'premium') throw new BadRequestException('No active premium subscription')
    const nowIso = new Date().toISOString()
    await this.client().from('profiles').update({ cancel_at_period_end: true, updated_at: nowIso }).eq('id', profile.id)
    await this.client()
      .from('subscriptions')
      .update({ cancel_at_period_end: true, status: 'cancelled', updated_at: nowIso })
      .eq('user_id', profile.id)
      .eq('status', 'active')
    return this.getSubscription(user)
  }
}
