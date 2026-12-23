import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import type { AuthUser } from '../auth/auth.types'
import type { ReviewItemRow, SrsCardRow } from '../common/rows'
import { MECHANICS } from '@prepkit/shared'
import { isPremiumProfile } from '../common/entitlements'
import { lagosDateKey } from '../common/validation'

@Injectable()
export class ReviewService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  async getQueue(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const isFree = !isPremiumProfile(profile)
    const nowIso = new Date().toISOString()
    const dayStart = `${lagosDateKey()}T00:00:00+01:00`
    const baseReview = this.client().from('review_items').select('*').eq('user_id', profile.id).is('resolved_at', null)
    const baseSrs = this.client().from('srs_cards').select('*').eq('user_id', profile.id).lte('due_at', nowIso)
    const reviewQuery = isFree ? baseReview.eq('subject', MECHANICS.freemium.freeSubject) : baseReview
    const reviewCountQuery = isFree
      ? this.client().from('review_items').select('*', { count: 'exact', head: true }).eq('user_id', profile.id).is('resolved_at', null).eq('subject', MECHANICS.freemium.freeSubject)
      : this.client().from('review_items').select('*', { count: 'exact', head: true }).eq('user_id', profile.id).is('resolved_at', null)
    const srsQuery = isFree ? baseSrs.eq('subject', MECHANICS.freemium.freeSubject) : baseSrs
    const srsCountQuery = isFree
      ? this.client().from('srs_cards').select('*', { count: 'exact', head: true }).eq('user_id', profile.id).lte('due_at', nowIso).eq('subject', MECHANICS.freemium.freeSubject)
      : this.client().from('srs_cards').select('*', { count: 'exact', head: true }).eq('user_id', profile.id).lte('due_at', nowIso)
    const [reviewResult, reviewCountResult, srsResult, srsCountResult, srsTodayResult] = await Promise.all([
      reviewQuery.order('last_wrong_at', { ascending: false }).limit(50),
      reviewCountQuery,
      srsQuery.order('due_at', { ascending: true }).limit(50),
      srsCountQuery,
      this.client()
        .from('attempts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('mode', 'srs')
        .gte('answered_at', dayStart),
    ])
    for (const result of [reviewResult, reviewCountResult, srsResult, srsCountResult, srsTodayResult]) {
      if (result.error) throw new InternalServerErrorException(result.error.message)
    }
    const reviewRows = (reviewResult.data ?? []) as ReviewItemRow[]
    const srsRows = (srsResult.data ?? []) as SrsCardRow[]
    const questionIds = [...new Set([...reviewRows.map((row) => row.question_id), ...srsRows.map((row) => row.question_id)])]
    const questions = await this.content.getQuestionsByIds(questionIds)
    const questionMap = new Map(questions.map((row) => [row.id, row]))
    const srsAttemptsToday = srsTodayResult.count ?? 0
    return {
      reviewCount: reviewCountResult.count ?? 0,
      reviewItems: reviewRows.map((item) => ({
        questionId: item.question_id,
        subject: item.subject,
        topicId: item.topic_id,
        wrongCount: item.wrong_count,
        consecutiveCorrect: item.consecutive_correct,
        lastWrongAt: item.last_wrong_at,
        question: questionMap.get(item.question_id)
          ? this.content.fullQuestion(questionMap.get(item.question_id)!)
          : null,
      })),
      srsDueCount: srsCountResult.count ?? 0,
      srsDailyLimit: null,
      srsAttemptsToday,
      srsRemainingToday: null,
      srsCards: srsRows.map((card) => ({
        questionId: card.question_id,
        subject: card.subject,
        topicId: card.topic_id,
        ease: Number(card.ease),
        intervalDays: card.interval_days,
        reps: card.reps,
        lapses: card.lapses,
        dueAt: card.due_at,
        lastReviewedAt: card.last_reviewed_at,
        question: questionMap.get(card.question_id)
          ? this.content.fullQuestion(questionMap.get(card.question_id)!)
          : null,
      })),
    }
  }
}
