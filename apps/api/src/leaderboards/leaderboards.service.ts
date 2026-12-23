import { BadRequestException, Inject, Injectable, InternalServerErrorException } from '@nestjs/common'
import { levelForXp } from '@prepkit/shared'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow } from '../common/rows'
import { optionalInt, requireString, isRecord } from '../common/validation'
import { lagosWeekStart } from '../common/time'

@Injectable()
export class LeaderboardsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  async get(user: AuthUser, query: Record<string, unknown>) {
    const profile = await this.content.ensureProfile(user)
    const scope = typeof query.scope === 'string' ? query.scope : 'national'
    const period = typeof query.period === 'string' ? query.period : 'weekly'
    if (!['national', 'state', 'school', 'squad'].includes(scope)) throw new BadRequestException('Invalid scope')
    if (period !== 'weekly' && period !== 'all') throw new BadRequestException('period must be weekly or all')
    const limit = optionalInt(query.limit, 'limit', 1, 100) ?? 50
    if (scope === 'squad') {
      const squadId = typeof query.squadId === 'string' ? query.squadId : ''
      if (!squadId) throw new BadRequestException('squadId is required')
      return this.squadLeaderboard(profile, squadId, period, limit)
    }
    let profilesQuery = this.client()
      .from('profiles')
      .select('id, name, state, school, xp, streak')
    if (scope === 'state') {
      if (!profile.state) return { scope, period, rows: [] }
      profilesQuery = profilesQuery.eq('state', profile.state)
    }
    if (scope === 'school') {
      if (!profile.school) return { scope, period, rows: [] }
      profilesQuery = profilesQuery.eq('school', profile.school)
    }
    const { data: profiles, error } = await profilesQuery
    if (error) throw new InternalServerErrorException(error.message)
    const profileRows = (profiles ?? []) as Array<Pick<ProfileRow, 'id' | 'name' | 'state' | 'school' | 'xp' | 'streak'>>
    const profilesById = new Map(profileRows.map((row) => [row.id, row]))
    let scores = new Map<string, number>()
    if (period === 'weekly') {
      const ids = profileRows.map((row) => row.id)
      if (ids.length > 0) {
        const { data: activity, error: activityError } = await this.client()
          .from('daily_activity')
          .select('user_id, xp_gained')
          .gte('activity_date', lagosWeekStart())
          .in('user_id', ids)
        if (activityError) throw new InternalServerErrorException(activityError.message)
        for (const row of (activity ?? []) as Array<{ user_id: string; xp_gained: number }>) {
          scores.set(row.user_id, (scores.get(row.user_id) ?? 0) + Number(row.xp_gained))
        }
      }
    } else {
      scores = new Map(profileRows.map((row) => [row.id, Number(row.xp)]))
    }
    const rows = profileRows
      .map((row) => ({
        userId: row.id,
        name: row.name || 'Candidate',
        state: row.state,
        school: row.school,
        xp: scores.get(row.id) ?? 0,
        totalXp: Number(row.xp),
        level: levelForXp(Number(row.xp)),
        streak: Number(row.streak),
        isMe: row.id === profile.id,
      }))
      .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name))
      .slice(0, limit)
      .map((row, index) => ({ rank: index + 1, ...row }))
    return { scope, period, rows }
  }

  private async squadLeaderboard(profile: ProfileRow, squadId: string, period: 'weekly' | 'all', limit: number) {
    const { data: members, error } = await this.client()
      .from('squad_members')
      .select('user_id')
      .eq('squad_id', squadId)
    if (error) throw new InternalServerErrorException(error.message)
    const memberIds = ((members ?? []) as Array<{ user_id: string }>).map((row) => row.user_id)
    if (memberIds.length === 0) return { scope: 'squad', period, rows: [] }
    const { data: profiles, error: profilesError } = await this.client()
      .from('profiles')
      .select('id, name, state, school, xp, streak')
      .in('id', memberIds)
    if (profilesError) throw new InternalServerErrorException(profilesError.message)
    const profileRows = (profiles ?? []) as Array<Pick<ProfileRow, 'id' | 'name' | 'state' | 'school' | 'xp' | 'streak'>>
    let scores = new Map<string, number>()
    if (period === 'weekly') {
      const { data: activity, error: activityError } = await this.client()
        .from('daily_activity')
        .select('user_id, xp_gained')
        .gte('activity_date', lagosWeekStart())
        .in('user_id', memberIds)
      if (activityError) throw new InternalServerErrorException(activityError.message)
      for (const row of (activity ?? []) as Array<{ user_id: string; xp_gained: number }>) {
        scores.set(row.user_id, (scores.get(row.user_id) ?? 0) + Number(row.xp_gained))
      }
    } else {
      scores = new Map(profileRows.map((row) => [row.id, Number(row.xp)]))
    }
    const rows = profileRows
      .map((row) => ({
        userId: row.id,
        name: row.name || 'Candidate',
        state: row.state,
        school: row.school,
        xp: scores.get(row.id) ?? 0,
        totalXp: Number(row.xp),
        level: levelForXp(Number(row.xp)),
        streak: Number(row.streak),
        isMe: row.id === profile.id,
      }))
      .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name))
      .slice(0, limit)
      .map((row, index) => ({ rank: index + 1, ...row }))
    return { scope: 'squad', period, rows }
  }
}
