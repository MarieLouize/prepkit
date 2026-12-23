import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import { NotificationsService } from '../notifications/notifications.service'
import type { ProfileRow } from '../common/rows'

@Injectable()
export class AchievementsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  async evaluate(profile: ProfileRow) {
    const [attemptsResult, mockResult, masteryResult, dailyResult, awardedResult] = await Promise.all([
      this.client().from('attempts').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
      this.client()
        .from('sessions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('kind', 'mock')
        .eq('status', 'submitted'),
      this.client()
        .from('topic_mastery')
        .select('topic_id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('state', 'mastered'),
      this.client()
        .from('daily_challenges')
        .select('user_id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .not('completed_at', 'is', null),
      this.client().from('user_achievements').select('achievement_id').eq('user_id', profile.id),
    ])
    for (const result of [attemptsResult, mockResult, masteryResult, dailyResult, awardedResult]) {
      if (result.error) throw new InternalServerErrorException(result.error.message)
    }
    const attempts = attemptsResult.count ?? 0
    const mocks = mockResult.count ?? 0
    const mastered = masteryResult.count ?? 0
    const dailyCompleted = dailyResult.count ?? 0
    const conditions: Record<string, boolean> = {
      first_steps: attempts >= 1,
      questions_50: attempts >= 50,
      first_mock: mocks >= 1,
      streak_7: profile.longest_streak >= 7,
      streak_30: profile.longest_streak >= 30,
      daily_first: dailyCompleted >= 1,
      mastery_5: mastered >= 5,
    }
    const existing = new Set(
      ((awardedResult.data ?? []) as Array<{ achievement_id: string }>).map((row) => row.achievement_id),
    )
    const newlyAwarded: string[] = []
    for (const [id, passed] of Object.entries(conditions)) {
      if (!passed || existing.has(id)) continue
      const { error } = await this.client()
        .from('user_achievements')
        .insert({ user_id: profile.id, achievement_id: id })
        .select('achievement_id')
      if (error) {
        if (!error.message.includes('duplicate')) throw new InternalServerErrorException(error.message)
        continue
      }
      newlyAwarded.push(id)
    }
    if (newlyAwarded.length > 0) {
      const { data: defs } = await this.client()
        .from('achievements')
        .select('id, title, description')
        .in('id', newlyAwarded)
      for (const def of (defs ?? []) as Array<{ id: string; title: string; description: string }>) {
        await this.notifications.create(profile.id, 'achievement', `Achievement unlocked: ${def.title}`, def.description, { achievementId: def.id })
      }
    }
    return newlyAwarded
  }

  async evaluateForUser(userId: string) {
    const { data, error } = await this.client().from('profiles').select('*').eq('id', userId).maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) return []
    return this.evaluate(data as ProfileRow)
  }

  async list(userId: string) {
    const profile = await this.client().from('profiles').select('*').eq('id', userId).maybeSingle()
    if (profile.error) throw new InternalServerErrorException(profile.error.message)
    if (profile.data) await this.evaluate(profile.data as ProfileRow)
    const [defsResult, awardedResult] = await Promise.all([
      this.client().from('achievements').select('*').order('sort_order', { ascending: true }),
      this.client().from('user_achievements').select('achievement_id, awarded_at').eq('user_id', userId),
    ])
    if (defsResult.error) throw new InternalServerErrorException(defsResult.error.message)
    if (awardedResult.error) throw new InternalServerErrorException(awardedResult.error.message)
    const awarded = new Map(
      ((awardedResult.data ?? []) as Array<{ achievement_id: string; awarded_at: string }>).map((row) => [row.achievement_id, row.awarded_at]),
    )
    return ((defsResult.data ?? []) as Array<Record<string, unknown>>).map((def) => ({
      id: def.id,
      title: def.title,
      description: def.description,
      icon: def.icon,
      category: def.category,
      unlocked: awarded.has(String(def.id)),
      awardedAt: awarded.get(String(def.id)) ?? null,
    }))
  }
}
