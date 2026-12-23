import { BadRequestException, Inject, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import { AuditService } from '../common/audit.service'
import type { AuthUser } from '../auth/auth.types'
import { isRecord, optionalInt, optionalString, requireString } from '../common/validation'

@Injectable()
export class AdminService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  async listReports(status?: string) {
    let query = this.client()
      .from('question_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
    if (status) query = query.eq('status', status)
    const { data, error } = await query
    if (error) throw new InternalServerErrorException(error.message)
    return data ?? []
  }

  async updateReport(admin: AuthUser, id: string, body: unknown) {
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const status = requireString(body.status, 'status', 1, 20)
    if (!['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) throw new BadRequestException('Invalid status')
    const note = optionalString(body.resolutionNote, 'resolutionNote', 500) ?? null
    const { data, error } = await this.client()
      .from('question_reports')
      .update({ status, resolution_note: note, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new NotFoundException('Report not found')
    await this.audit.log(admin.id, 'question_report.update', 'question_report', id, { status, note })
    return data
  }

  async updateQuestion(admin: AuthUser, id: string, body: unknown) {
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const patch: Record<string, unknown> = {}
    if ('answer' in body) {
      const answer = requireString(body.answer, 'answer', 1, 1).toUpperCase()
      if (!['A', 'B', 'C', 'D', 'E'].includes(answer)) throw new BadRequestException('answer must be A-E')
      patch.answer = answer
    }
    if ('explanation' in body) patch.explanation = optionalString(body.explanation, 'explanation', 4000) ?? null
    if ('stem' in body) patch.stem = requireString(body.stem, 'stem', 4, 4000)
    if (Object.keys(patch).length === 0) throw new BadRequestException('Nothing to update')
    const { data, error } = await this.client()
      .from('jamb_questions')
      .update(patch)
      .eq('id', id)
      .select('id, subject, year, topic_id, stem, options, answer, explanation')
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new NotFoundException('Question not found')
    await this.audit.log(admin.id, 'question.update', 'jamb_question', id, patch)
    return data
  }

  async listAuditLogs(limit = 100) {
    const { data, error } = await this.client()
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(Math.min(500, Math.max(1, limit)))
    if (error) throw new InternalServerErrorException(error.message)
    return data ?? []
  }

  async metrics() {
    const [usersResult, premiumResult, attemptsResult, mockResult, reportsResult, subsResult, transactionsResult, flagsResult] = await Promise.all([
      this.client().from('profiles').select('id', { count: 'exact', head: true }),
      this.client().from('profiles').select('id', { count: 'exact', head: true }).eq('subscription_tier', 'premium'),
      this.client().from('attempts').select('id', { count: 'exact', head: true }),
      this.client().from('sessions').select('id', { count: 'exact', head: true }).eq('kind', 'mock').eq('status', 'submitted'),
      this.client().from('question_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      this.client().from('subscriptions').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      this.client().from('payment_transactions').select('amount_kobo, status').eq('status', 'success'),
      this.client().from('fraud_flags').select('id', { count: 'exact', head: true }).is('resolved_at', null),
    ])
    for (const result of [usersResult, premiumResult, attemptsResult, mockResult, reportsResult, subsResult, transactionsResult, flagsResult]) {
      if (result.error) throw new InternalServerErrorException(result.error.message)
    }
    const revenueKobo = ((transactionsResult.data ?? []) as Array<{ amount_kobo: number }>).reduce(
      (sum, row) => sum + Number(row.amount_kobo),
      0,
    )
    return {
      users: usersResult.count ?? 0,
      premiumUsers: premiumResult.count ?? 0,
      attempts: attemptsResult.count ?? 0,
      submittedMocks: mockResult.count ?? 0,
      openReports: reportsResult.count ?? 0,
      activeSubscriptions: subsResult.count ?? 0,
      successfulTransactions: (transactionsResult.data ?? []).length,
      revenueNgn: Math.round(revenueKobo / 100),
      openFraudFlags: flagsResult.count ?? 0,
    }
  }

  async listFraudFlags() {
    const { data, error } = await this.client()
      .from('fraud_flags')
      .select('*')
      .is('resolved_at', null)
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw new InternalServerErrorException(error.message)
    return data ?? []
  }

  async resolveFraudFlag(admin: AuthUser, id: string) {
    const { data, error } = await this.client()
      .from('fraud_flags')
      .update({ resolved_at: new Date().toISOString() })
      .eq('id', Number(id))
      .select('*')
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new NotFoundException('Flag not found')
    await this.audit.log(admin.id, 'fraud_flag.resolve', 'fraud_flag', id)
    return data
  }
}
