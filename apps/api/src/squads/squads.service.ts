import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow } from '../common/rows'
import { isPremiumProfile } from '../common/entitlements'
import { isRecord, optionalInt, optionalString, requireString } from '../common/validation'
import { lagosWeekStart, randomCode } from '../common/time'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

@Injectable()
export class SquadsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  private requireUuid(id: string): string {
    if (!UUID_RE.test(id)) throw new BadRequestException('Invalid squad id')
    return id
  }

  async squadRankings(limit = 50) {
    const weekStart = lagosWeekStart()
    const [squadsResult, membersResult, activityResult] = await Promise.all([
      this.client().from('squads').select('*'),
      this.client().from('squad_members').select('squad_id, user_id, role'),
      this.client().from('daily_activity').select('user_id, xp_gained').gte('activity_date', weekStart),
    ])
    for (const result of [squadsResult, membersResult, activityResult]) {
      if (result.error) throw new InternalServerErrorException(result.error.message)
    }
    const xpByUser = new Map<string, number>()
    for (const row of (activityResult.data ?? []) as Array<{ user_id: string; xp_gained: number }>) {
      xpByUser.set(row.user_id, (xpByUser.get(row.user_id) ?? 0) + Number(row.xp_gained))
    }
    const membersBySquad = new Map<string, Array<{ user_id: string; role: string }>>()
    for (const member of (membersResult.data ?? []) as Array<{ squad_id: string; user_id: string; role: string }>) {
      const list = membersBySquad.get(member.squad_id) ?? []
      list.push({ user_id: member.user_id, role: member.role })
      membersBySquad.set(member.squad_id, list)
    }
    const ranked = ((squadsResult.data ?? []) as Array<Record<string, unknown>>).map((squad) => {
      const members = membersBySquad.get(String(squad.id)) ?? []
      const weeklyXp = members.reduce((sum, member) => sum + (xpByUser.get(member.user_id) ?? 0), 0)
      return {
        id: squad.id,
        name: squad.name,
        emoji: squad.emoji,
        description: squad.description,
        privacy: squad.privacy,
        targetXp: squad.target_xp,
        memberCount: members.length,
        weeklyXp,
        rank: 0,
      }
    })
    ranked.sort((a, b) => b.weeklyXp - a.weeklyXp || String(a.name).localeCompare(String(b.name)))
    ranked.forEach((squad, index) => { squad.rank = index + 1 })
    return ranked.slice(0, limit)
  }

  async list(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const { data: memberships, error } = await this.client()
      .from('squad_members')
      .select('squad_id, role')
      .eq('user_id', profile.id)
    if (error) throw new InternalServerErrorException(error.message)
    const ids = ((memberships ?? []) as Array<{ squad_id: string; role: string }>).map((row) => row.squad_id)
    if (ids.length === 0) return []
    const rankings = await this.squadRankings(1000)
    const rankMap = new Map(rankings.map((row) => [String(row.id), row]))
    return ((memberships ?? []) as Array<{ squad_id: string; role: string }>)
      .map((membership) => {
        const rank = rankMap.get(membership.squad_id)
        return rank ? { ...rank, myRole: membership.role } : null
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
  }

  async discover(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const [memberships, rankings] = await Promise.all([
      this.client().from('squad_members').select('squad_id').eq('user_id', profile.id),
      this.squadRankings(100),
    ])
    if (memberships.error) throw new InternalServerErrorException(memberships.error.message)
    const joined = new Set(
      ((memberships.data ?? []) as Array<{ squad_id: string }>).map((row) => row.squad_id),
    )
    return rankings.filter((row) => row.privacy === 'open' && !joined.has(String(row.id)))
  }

  async leaderboard() {
    return this.squadRankings(50)
  }

  async create(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isPremiumProfile(profile)) {
      throw new HttpException(
        { statusCode: HttpStatus.PAYMENT_REQUIRED, code: 'PREMIUM_REQUIRED', message: 'Squad creation requires PrepKit Premium.' },
        HttpStatus.PAYMENT_REQUIRED,
      )
    }
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const name = requireString(body.name, 'name', 2, 50)
    const emoji = optionalString(body.emoji, 'emoji', 8) || '🛡️'
    const description = optionalString(body.description, 'description', 200) ?? ''
    const privacy = body.privacy === 'open' ? 'open' : 'invite'
    const targetXp = optionalInt(body.targetXp, 'targetXp', 100, 1_000_000) ?? 5000
    const inviteCode = randomCode(8)
    const { data: squad, error } = await this.client()
      .from('squads')
      .insert({ name, emoji, description, owner_id: profile.id, invite_code: inviteCode, privacy, target_xp: targetXp })
      .select('*')
      .single()
    if (error) throw new InternalServerErrorException(error.message)
    const { error: memberError } = await this.client()
      .from('squad_members')
      .insert({ squad_id: squad.id, user_id: profile.id, role: 'host' })
    if (memberError) throw new InternalServerErrorException(memberError.message)
    return this.detail(profile, String(squad.id))
  }

  private async detail(profile: ProfileRow, squadId: string, isMember = true) {
    const { data: squad, error } = await this.client().from('squads').select('*').eq('id', squadId).maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!squad) throw new NotFoundException('Squad not found')
    const { data: members, error: memberError } = await this.client()
      .from('squad_members')
      .select('user_id, role, joined_at')
      .eq('squad_id', squadId)
    if (memberError) throw new InternalServerErrorException(memberError.message)
    const memberRows = (members ?? []) as Array<{ user_id: string; role: string; joined_at: string }>
    const memberIds = memberRows.map((row) => row.user_id)
    let xpByUser = new Map<string, number>()
    if (memberIds.length > 0) {
      const { data: activity, error: activityError } = await this.client()
        .from('daily_activity')
        .select('user_id, xp_gained')
        .in('user_id', memberIds)
        .gte('activity_date', lagosWeekStart())
      if (activityError) throw new InternalServerErrorException(activityError.message)
      xpByUser = new Map<string, number>()
      for (const row of (activity ?? []) as Array<{ user_id: string; xp_gained: number }>) {
        xpByUser.set(row.user_id, (xpByUser.get(row.user_id) ?? 0) + Number(row.xp_gained))
      }
    }
    const profiles = memberIds.length > 0
      ? (await this.client().from('profiles').select('id, name, state, school, xp, streak').in('id', memberIds)).data ?? []
      : []
    const profileMap = new Map((profiles as Array<Record<string, unknown>>).map((row) => [String(row.id), row]))
    const memberList = memberRows
      .map((member) => {
        const userProfile = profileMap.get(member.user_id)
        return {
          userId: member.user_id,
          name: String(userProfile?.name ?? 'Candidate'),
          state: userProfile?.state ?? '',
          school: userProfile?.school ?? '',
          role: member.role,
          weeklyXp: xpByUser.get(member.user_id) ?? 0,
          totalXp: Number(userProfile?.xp ?? 0),
          streak: Number(userProfile?.streak ?? 0),
          isMe: member.user_id === profile.id,
          joinedAt: member.joined_at,
        }
      })
      .sort((a, b) => b.weeklyXp - a.weeklyXp || a.name.localeCompare(b.name))
    const squadRow = squad as Record<string, unknown>
    return {
      id: squadRow.id,
      name: squadRow.name,
      emoji: squadRow.emoji,
      description: squadRow.description,
      privacy: squadRow.privacy,
      targetXp: squadRow.target_xp,
      ownerId: squadRow.owner_id,
      inviteCode: isMember ? squadRow.invite_code : undefined,
      memberCount: memberList.length,
      weeklyXp: memberList.reduce((sum, member) => sum + member.weeklyXp, 0),
      members: memberList,
      createdAt: squadRow.created_at,
      isHost: squadRow.owner_id === profile.id,
      isMember,
    }
  }

  async get(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    this.requireUuid(id)
    const { data: membership } = await this.client()
      .from('squad_members')
      .select('role')
      .eq('squad_id', id)
      .eq('user_id', profile.id)
      .maybeSingle()
    const { data: squad } = await this.client().from('squads').select('privacy, owner_id').eq('id', id).maybeSingle()
    if (!squad) throw new NotFoundException('Squad not found')
    const canView = Boolean(membership) || (squad as Record<string, unknown>).privacy === 'open'
    if (!canView) throw new ForbiddenException('Join this squad to view it')
    return this.detail(profile, id, Boolean(membership))
  }

  async join(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    let squadRow: Record<string, unknown>
    if (typeof body.squadId === 'string') {
      const squadId = this.requireUuid(body.squadId)
      const { data: squad, error } = await this.client()
        .from('squads')
        .select('id, privacy')
        .eq('id', squadId)
        .maybeSingle()
      if (error) throw new InternalServerErrorException(error.message)
      if (!squad) throw new NotFoundException('Squad not found')
      squadRow = squad as Record<string, unknown>
      if (squadRow.privacy !== 'open') throw new BadRequestException('This squad is invite-only')
    } else {
      const code = requireString(body.inviteCode, 'inviteCode', 4, 20).toUpperCase()
      const { data: squad, error } = await this.client().from('squads').select('id, privacy').eq('invite_code', code).maybeSingle()
      if (error) throw new InternalServerErrorException(error.message)
      if (!squad) throw new NotFoundException('Invalid invite code')
      squadRow = squad as Record<string, unknown>
    }
    const { error: insertError } = await this.client()
      .from('squad_members')
      .insert({ squad_id: squadRow.id, user_id: profile.id, role: 'member' })
    if (insertError && !insertError.message.includes('duplicate')) {
      throw new InternalServerErrorException(insertError.message)
    }
    return this.detail(profile, String(squadRow.id))
  }

  private async requireHost(profile: ProfileRow, id: string) {
    this.requireUuid(id)
    const { data: squad, error } = await this.client().from('squads').select('*').eq('id', id).maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!squad) throw new NotFoundException('Squad not found')
    if ((squad as Record<string, unknown>).owner_id !== profile.id) throw new ForbiddenException('Host only')
    return squad as Record<string, unknown>
  }

  async update(user: AuthUser, id: string, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    await this.requireHost(profile, id)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const patch: Record<string, unknown> = {}
    if ('name' in body) patch.name = requireString(body.name, 'name', 2, 50)
    if ('emoji' in body) patch.emoji = optionalString(body.emoji, 'emoji', 8) || '🛡️'
    if ('description' in body) patch.description = optionalString(body.description, 'description', 200) ?? ''
    if ('privacy' in body) patch.privacy = body.privacy === 'open' ? 'open' : 'invite'
    if ('targetXp' in body) patch.target_xp = optionalInt(body.targetXp, 'targetXp', 100, 1_000_000) ?? 5000
    if (Object.keys(patch).length > 0) {
      const { error } = await this.client().from('squads').update(patch).eq('id', id)
      if (error) throw new InternalServerErrorException(error.message)
    }
    return this.detail(profile, id)
  }

  async remove(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    await this.requireHost(profile, id)
    const { error } = await this.client().from('squads').delete().eq('id', id)
    if (error) throw new InternalServerErrorException(error.message)
    return { ok: true }
  }

  async leave(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    this.requireUuid(id)
    const { data: squad } = await this.client().from('squads').select('owner_id').eq('id', id).maybeSingle()
    if (!squad) throw new NotFoundException('Squad not found')
    if ((squad as Record<string, unknown>).owner_id === profile.id) {
      throw new BadRequestException('Host must transfer host or delete the squad')
    }
    const { error } = await this.client()
      .from('squad_members')
      .delete()
      .eq('squad_id', id)
      .eq('user_id', profile.id)
    if (error) throw new InternalServerErrorException(error.message)
    return { ok: true }
  }

  async regenerateInvite(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    await this.requireHost(profile, id)
    const inviteCode = randomCode(8)
    const { error } = await this.client().from('squads').update({ invite_code: inviteCode }).eq('id', id)
    if (error) throw new InternalServerErrorException(error.message)
    return { inviteCode }
  }

  async transferHost(user: AuthUser, id: string, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    await this.requireHost(profile, id)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const newOwnerId = requireString(body.userId, 'userId', 10, 80)
    if (!UUID_RE.test(newOwnerId)) throw new BadRequestException('Invalid userId')
    const { data: member } = await this.client()
      .from('squad_members')
      .select('user_id')
      .eq('squad_id', id)
      .eq('user_id', newOwnerId)
      .maybeSingle()
    if (!member) throw new BadRequestException('New host must be a squad member')
    await this.client().from('squads').update({ owner_id: newOwnerId }).eq('id', id)
    await this.client().from('squad_members').update({ role: 'member' }).eq('squad_id', id).eq('user_id', profile.id)
    await this.client().from('squad_members').update({ role: 'host' }).eq('squad_id', id).eq('user_id', newOwnerId)
    return this.detail(profile, id)
  }
}
