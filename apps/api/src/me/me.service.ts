import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import { ProgressService } from '../progress/progress.service'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow } from '../common/rows'
import {
  SUBJECT_CODES,
  isRecord,
  isSubjectCode,
  optionalInt,
  optionalString,
} from '../common/validation'

@Injectable()
export class MeService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(ProgressService) private readonly progress: ProgressService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  async getMe(profile: ProfileRow) {
    const readiness = await this.progress.computeReadiness(profile)
    return this.progress.profileSummary(profile, readiness.score)
  }

  async updateMe(user: AuthUser, body: unknown) {
    const input = isRecord(body) ? body : {}
    const profile = await this.content.ensureProfile(user)
    const patch: Record<string, unknown> = {}
    if ('name' in input) {
      const name = optionalString(input.name, 'name', 80)
      if (name !== undefined && name.length < 2) throw new BadRequestException('name must be at least 2 characters')
      patch.name = name ?? ''
    }
    if ('examYear' in input) patch.exam_year = optionalInt(input.examYear, 'examYear', 2026, 2035)
    if ('state' in input) patch.state = optionalString(input.state, 'state', 80) ?? ''
    if ('school' in input) patch.school = optionalString(input.school, 'school', 120) ?? ''
    if ('targetCourse' in input) patch.target_course = optionalString(input.targetCourse, 'targetCourse', 120) ?? ''
    if ('targetScore' in input) patch.target_score = optionalInt(input.targetScore, 'targetScore', 0, 400)
    if ('dailyGoal' in input) patch.daily_goal = optionalString(input.dailyGoal, 'dailyGoal', 80) ?? ''
    if ('dailyGoalQuestions' in input) patch.daily_goal_questions = optionalInt(input.dailyGoalQuestions, 'dailyGoalQuestions', 5, 200)
    if ('subjects' in input) {
      if (!Array.isArray(input.subjects)) throw new BadRequestException('subjects must be an array')
      const subjects = input.subjects.filter((item): item is string => typeof item === 'string')
      if (subjects.length !== input.subjects.length) throw new BadRequestException('subjects must contain only subject codes')
      const unique = [...new Set(subjects)]
      if (!unique.includes('ENG')) throw new BadRequestException('English is compulsory')
      if (unique.length !== 4) throw new BadRequestException('Choose English plus three electives')
      if (!unique.every(isSubjectCode)) {
        throw new BadRequestException(`subjects must be from ${SUBJECT_CODES.join(', ')}`)
      }
      patch.subjects = unique
    }
    if ('preferences' in input) {
      if (!isRecord(input.preferences)) throw new BadRequestException('preferences must be an object')
      patch.preferences = input.preferences
    }
    if ('setupComplete' in input) {
      if (typeof input.setupComplete !== 'boolean') throw new BadRequestException('setupComplete must be a boolean')
      if (input.setupComplete) {
        const merged = { ...profile, ...patch } as ProfileRow
        if (!merged.name || merged.name.trim().length < 2) throw new BadRequestException('name is required')
        if (!merged.state || !merged.state.trim()) throw new BadRequestException('state is required')
        if (!merged.target_course || !merged.target_course.trim()) throw new BadRequestException('targetCourse is required')
        if (!Array.isArray(merged.subjects) || !merged.subjects.includes('ENG') || merged.subjects.length !== 4) {
          throw new BadRequestException('Choose English plus three electives')
        }
        patch.setup_complete = true
      } else {
        patch.setup_complete = false
      }
    }
    if (Object.keys(patch).length === 0) return this.getMe(profile)
    const firstSetup = patch.setup_complete === true && !profile.setup_complete
    const { data, error } = await this.client()
      .from('profiles')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select('*')
      .single()
    if (error) throw new InternalServerErrorException(error.message)
    let updated = data as ProfileRow
    if (firstSetup) {
      const [xpResult, gemResult] = await Promise.all([
        this.client().rpc('award_xp', {
          p_user_id: user.id,
          p_amount: 50,
          p_reason: 'setup_bonus',
          p_ref_id: 'profile',
        }),
        this.client().rpc('award_gems', {
          p_user_id: user.id,
          p_amount: 20,
          p_reason: 'setup_bonus',
          p_ref_id: 'profile',
        }),
      ])
      if (xpResult.error) throw new InternalServerErrorException(xpResult.error.message)
      if (gemResult.error) throw new InternalServerErrorException(gemResult.error.message)
      const refreshed = await this.content.getProfile(user.id)
      if (refreshed) updated = refreshed
    }
    return this.getMe(updated)
  }

  private async fetchAttempts(userId: string) {
    const page = 1000
    const all: Array<Record<string, unknown>> = []
    for (let from = 0; from < 20000; from += page) {
      const { data, error } = await this.client()
        .from('attempts')
        .select('client_id, question_id, subject, topic_id, chosen, correct, ms, mode, error_type, answered_at')
        .eq('user_id', userId)
        .order('answered_at', { ascending: true })
        .range(from, from + page - 1)
      if (error) throw new InternalServerErrorException(error.message)
      const rows = (data ?? []) as Array<Record<string, unknown>>
      all.push(...rows)
      if (rows.length < page) return { rows: all, truncated: false }
    }
    return { rows: all, truncated: true }
  }

  async exportData(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const [attempts, mastery, srs, sessions, subscriptions, transactions, links] = await Promise.all([
      this.fetchAttempts(profile.id),
      this.client().from('topic_mastery').select('*').eq('user_id', profile.id),
      this.client().from('srs_cards').select('*').eq('user_id', profile.id),
      this.client().from('sessions').select('id, kind, subject_codes, status, is_preview, started_at, submitted_at, score, predicted, percentile').eq('user_id', profile.id).order('started_at', { ascending: false }).limit(1000),
      this.client().from('subscriptions').select('*').eq('user_id', profile.id),
      this.client().from('payment_transactions').select('reference, plan_code, amount_kobo, status, channel, paid_at, created_at').eq('user_id', profile.id),
      this.client().from('parent_links').select('id, parent_id, student_id, status, linked_at, revoked_at').or(`parent_id.eq.${profile.id},student_id.eq.${profile.id}`),
    ])
    for (const result of [mastery, srs, sessions, subscriptions, transactions, links]) {
      if (result.error) throw new InternalServerErrorException(result.error.message)
    }
    return {
      exportedAt: new Date().toISOString(),
      profile,
      attempts: attempts.rows,
      attemptsTruncated: attempts.truncated,
      topicMastery: mastery.data ?? [],
      srsCards: srs.data ?? [],
      sessions: sessions.data ?? [],
      subscriptions: subscriptions.data ?? [],
      transactions: transactions.data ?? [],
      parentLinks: links.data ?? [],
    }
  }

  async deleteAccount(user: AuthUser, body: unknown) {
    if (!isRecord(body) || body.confirm !== 'DELETE') {
      throw new BadRequestException('Send { "confirm": "DELETE" } to delete your account')
    }
    const profile = await this.content.ensureProfile(user)
    await this.client().from('profiles').delete().eq('id', profile.id)
    const { error } = await this.client().auth.admin.deleteUser(profile.id)
    if (error) throw new InternalServerErrorException(error.message)
    return { ok: true }
  }
}
