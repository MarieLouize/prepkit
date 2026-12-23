import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common'
import { MECHANICS } from '@prepkit/shared'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import type { AuthUser } from '../auth/auth.types'
import type { DailyChallengeRow } from '../common/rows'
import { accessibleSubjectsForProfile } from '../common/entitlements'
import { SUBJECT_CODES, lagosDateKey } from '../common/validation'

@Injectable()
export class DailyService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  async get(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const date = lagosDateKey()
    let challenge: DailyChallengeRow | null = null
    const existing = await this.client()
      .from('daily_challenges')
      .select('*')
      .eq('user_id', profile.id)
      .eq('challenge_date', date)
      .maybeSingle()
    if (existing.error) throw new InternalServerErrorException(existing.error.message)
    challenge = (existing.data as DailyChallengeRow | null) ?? null
    if (!challenge) {
      const subjects = accessibleSubjectsForProfile(profile)
      const ids = await this.content.pickDailyQuestionIds(
        subjects.length > 0 ? subjects : SUBJECT_CODES,
        date,
        MECHANICS.session.dailyChallengeCount,
      )
      if (ids.length === 0) throw new InternalServerErrorException('No questions available for today')
      const inserted = await this.client()
        .from('daily_challenges')
        .insert({ user_id: profile.id, challenge_date: date, question_ids: ids })
        .select('*')
        .single()
      if (inserted.error) {
        const retry = await this.client()
          .from('daily_challenges')
          .select('*')
          .eq('user_id', profile.id)
          .eq('challenge_date', date)
          .maybeSingle()
        if (retry.error || !retry.data) throw new InternalServerErrorException(inserted.error.message)
        challenge = retry.data as DailyChallengeRow
      } else {
        challenge = inserted.data as DailyChallengeRow
      }
    }
    const questions = await this.content.getQuestionsByIds(challenge.question_ids)
    return {
      date,
      questionIds: challenge.question_ids,
      completed: Boolean(challenge.completed_at),
      completedAt: challenge.completed_at,
      score: challenge.score,
      questions: questions.map((row) => this.content.sanitizeQuestion(row)),
    }
  }
}
