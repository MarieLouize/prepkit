import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common'
import {
  computeReadiness,
  levelProgress,
  lagosDateKey,
  type ReadinessResult,
  type ReadinessTopic,
  type SubjectCode,
} from '@prepkit/shared'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import type { MasteryRow, ProfileRow, SessionRow } from '../common/rows'
import {
  accessibleSubjectsForProfile,
  profileEntitlement,
} from '../common/entitlements'

@Injectable()
export class ProgressService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  async computeReadiness(profile: ProfileRow): Promise<ReadinessResult> {
    const subjects = accessibleSubjectsForProfile(profile)
    const [topics, masteryResult, activityResult] = await Promise.all([
      this.content.listTopics(subjects),
      this.client().from('topic_mastery').select('*').eq('user_id', profile.id),
      this.client()
        .from('daily_activity')
        .select('activity_date')
        .eq('user_id', profile.id)
        .gte('activity_date', lagosDateKey(Date.now() - 14 * 86400000))
        .order('activity_date', { ascending: true }),
    ])
    if (masteryResult.error) throw new InternalServerErrorException(masteryResult.error.message)
    if (activityResult.error) throw new InternalServerErrorException(activityResult.error.message)
    const masteryRows = (masteryResult.data ?? []) as MasteryRow[]
    const masteryByTopic = new Map(masteryRows.map((row) => [row.topic_id, row]))
    const activeDates = ((activityResult.data ?? []) as Array<{ activity_date: string }>).map((row) => row.activity_date)
    const readinessTopics: ReadinessTopic[] = topics.map((topic) => {
      const mastery = masteryByTopic.get(topic.id)
      const weight = topic.weighted_yield_pct > 0 ? Number(topic.weighted_yield_pct) : topic.total_questions > 0 ? 0.01 : 0
      return {
        topicId: topic.id,
        subject: topic.subject as SubjectCode,
        weight,
        attempts: mastery?.attempts ?? 0,
        correct: mastery?.correct ?? 0,
        accuracy: mastery ? Number(mastery.accuracy) : 0,
        lastSeenAt: mastery?.last_seen ? Date.parse(mastery.last_seen) : undefined,
      }
    })
    const result = computeReadiness({
      subjects,
      topics: readinessTopics,
      activeDates,
      today: lagosDateKey(),
    })
    await this.client()
      .from('profiles')
      .update({ readiness: result.score, updated_at: new Date().toISOString() })
      .eq('id', profile.id)
    return result
  }

  profileSummary(profile: ProfileRow, readiness?: number) {
    const progress = levelProgress(profile.xp)
    return {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      examYear: profile.exam_year,
      state: profile.state,
      targetCourse: profile.target_course,
      targetScore: profile.target_score,
      dailyGoal: profile.daily_goal,
      dailyGoalQuestions: profile.daily_goal_questions,
      subjects: profile.subjects,
      setupComplete: profile.setup_complete,
      xp: profile.xp,
      gems: profile.gems,
      level: progress.level,
      levelProgress: progress,
      streak: profile.streak,
      longestStreak: profile.longest_streak,
      freezes: profile.freezes,
      lastActiveDate: profile.last_active_date,
      readiness: readiness ?? Number(profile.readiness),
      subscriptionTier: profileEntitlement(profile).tier,
      subscriptionExpiresAt: profile.subscription_expires_at,
      cancelAtPeriodEnd: profile.cancel_at_period_end,
      premiumMockCredits: profile.premium_mock_credits,
      role: profile.role,
      school: profile.school,
      isAdmin: profile.is_admin,
      entitlement: profileEntitlement(profile),
      preferences: profile.preferences ?? {},
    }
  }

  async getProgress(profile: ProfileRow) {
    const readiness = await this.computeReadiness(profile)
    const subjects = accessibleSubjectsForProfile(profile)
    const [topics, masteryResult, sessionsResult, reviewResult, srsResult, activityResult, attemptsResult] = await Promise.all([
      this.content.listTopics(subjects),
      this.client().from('topic_mastery').select('*').eq('user_id', profile.id),
      this.client()
        .from('sessions')
        .select('id, kind, predicted, percentile, score, submitted_at, subject_codes')
        .eq('user_id', profile.id)
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: false })
        .limit(20),
      this.client()
        .from('review_items')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .is('resolved_at', null),
      this.client()
        .from('srs_cards')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .lte('due_at', new Date().toISOString()),
      this.client()
        .from('daily_activity')
        .select('activity_date, question_count, xp_gained, goal_bonus_awarded')
        .eq('user_id', profile.id)
        .order('activity_date', { ascending: false })
        .limit(14),
      this.client()
        .from('attempts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id),
    ])
    for (const result of [masteryResult, sessionsResult, reviewResult, srsResult, activityResult, attemptsResult]) {
      if (result.error) throw new InternalServerErrorException(result.error.message)
    }
    const masteryRows = (masteryResult.data ?? []) as MasteryRow[]
    const masteryByTopic = new Map(masteryRows.map((row) => [row.topic_id, row]))
    const weakTopics = topics
      .map((topic) => {
        const mastery = masteryByTopic.get(topic.id)
        const weight = topic.weighted_yield_pct > 0 ? Number(topic.weighted_yield_pct) : 0.01
        const accuracy = mastery ? Number(mastery.accuracy) : 0
        return {
          topicId: topic.id,
          title: topic.title,
          subject: topic.subject,
          yieldPct: Number(topic.yield_pct),
          weightedYieldPct: Number(topic.weighted_yield_pct),
          attempts: mastery?.attempts ?? 0,
          accuracy,
          state: mastery?.state ?? 'not_started',
          priorityScore: Math.round(weight * (1 - accuracy / 100) * 100) / 100,
        }
      })
      .filter((topic) => topic.priorityScore > 0)
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .slice(0, 8)
    const sessions = ((sessionsResult.data ?? []) as Array<Pick<SessionRow, 'id' | 'kind' | 'predicted' | 'percentile' | 'score' | 'submitted_at' | 'subject_codes'>>)
      .reverse()
      .map((session) => ({
        id: session.id,
        kind: session.kind,
        predicted: session.predicted === null ? null : Number(session.predicted),
        percentile: session.percentile,
        score: session.score === null ? null : Number(session.score),
        submittedAt: session.submitted_at,
        subjectCodes: session.subject_codes,
      }))
    return {
      profile: this.profileSummary(profile, readiness.score),
      readiness,
      weakTopics,
      masteredTopics: masteryRows.filter((row) => row.state === 'mastered').length,
      trackedTopics: topics.length,
      attemptedTopics: masteryRows.length,
      attemptsCount: attemptsResult.count ?? 0,
      reviewCount: reviewResult.count ?? 0,
      srsDueCount: srsResult.count ?? 0,
      scoreTrend: sessions,
      dailyActivity: activityResult.data ?? [],
    }
  }
}
