import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { levelForXp } from '@prepkit/shared'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import { AuditService } from '../common/audit.service'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow } from '../common/rows'
import { isRecord, optionalInt, optionalString, requireString } from '../common/validation'
import { lagosWeekStart, randomCode } from '../common/time'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'institution'
}

@Injectable()
export class InstitutionsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  private requireUuid(id: string): string {
    if (!UUID_RE.test(id)) throw new BadRequestException('Invalid institution id')
    return id
  }

  private async membership(profile: ProfileRow, institutionId: string) {
    this.requireUuid(institutionId)
    const { data, error } = await this.client()
      .from('institution_members')
      .select('role, institution_id')
      .eq('institution_id', institutionId)
      .eq('user_id', profile.id)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new ForbiddenException('Not a member of this institution')
    return data as { role: string; institution_id: string }
  }

  private async memberSummaries(institutionId: string) {
    const { data: members, error } = await this.client()
      .from('institution_members')
      .select('user_id, role, joined_at')
      .eq('institution_id', institutionId)
    if (error) throw new InternalServerErrorException(error.message)
    const memberRows = (members ?? []) as Array<{ user_id: string; role: string; joined_at: string }>
    const ids = memberRows.map((row) => row.user_id)
    if (ids.length === 0) return []
    const [profilesResult, activityResult] = await Promise.all([
      this.client().from('profiles').select('id, name, state, school, xp, streak, readiness').in('id', ids),
      this.client().from('daily_activity').select('user_id, xp_gained').in('user_id', ids).gte('activity_date', lagosWeekStart()),
    ])
    if (profilesResult.error) throw new InternalServerErrorException(profilesResult.error.message)
    if (activityResult.error) throw new InternalServerErrorException(activityResult.error.message)
    const profiles = new Map(
      ((profilesResult.data ?? []) as Array<Record<string, unknown>>).map((row) => [String(row.id), row]),
    )
    const weekly = new Map<string, number>()
    for (const row of (activityResult.data ?? []) as Array<{ user_id: string; xp_gained: number }>) {
      weekly.set(row.user_id, (weekly.get(row.user_id) ?? 0) + Number(row.xp_gained))
    }
    return memberRows.map((member) => {
      const profile = profiles.get(member.user_id)
      return {
        userId: member.user_id,
        name: String(profile?.name ?? 'Candidate'),
        role: member.role,
        state: profile?.state ?? '',
        school: profile?.school ?? '',
        weeklyXp: weekly.get(member.user_id) ?? 0,
        totalXp: Number(profile?.xp ?? 0),
        level: levelForXp(Number(profile?.xp ?? 0)),
        streak: Number(profile?.streak ?? 0),
        readiness: Number(profile?.readiness ?? 0),
        joinedAt: member.joined_at,
      }
    })
  }

  async list(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const { data: memberships, error } = await this.client()
      .from('institution_members')
      .select('institution_id, role')
      .eq('user_id', profile.id)
    if (error) throw new InternalServerErrorException(error.message)
    const rows = (memberships ?? []) as Array<{ institution_id: string; role: string }>
    if (rows.length === 0) return []
    const ids = rows.map((row) => row.institution_id)
    const { data: institutions, error: instError } = await this.client().from('institutions').select('*').in('id', ids)
    if (instError) throw new InternalServerErrorException(instError.message)
    const instMap = new Map((institutions ?? [] as Array<Record<string, unknown>>).map((row) => [String(row.id), row]))
    const counts = await Promise.all(ids.map(async (id) => {
      const { count } = await this.client().from('institution_members').select('*', { count: 'exact', head: true }).eq('institution_id', id)
      return [id, count ?? 0] as const
    }))
    const countMap = new Map(counts)
    return rows
      .map((row) => {
        const inst = instMap.get(row.institution_id)
        if (!inst) return null
        return {
          id: inst.id,
          name: inst.name,
          slug: inst.slug,
          ownerId: inst.owner_id,
          myRole: row.role,
          memberCount: countMap.get(row.institution_id) ?? 0,
          createdAt: inst.created_at,
        }
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
  }

  async create(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const name = requireString(body.name, 'name', 2, 100)
    const slugBase = slugify(name)
    const slug = `${slugBase}-${randomCode(4).toLowerCase()}`
    const { data, error } = await this.client()
      .from('institutions')
      .insert({ name, slug, owner_id: profile.id })
      .select('*')
      .single()
    if (error) throw new InternalServerErrorException(error.message)
    const institution = data as Record<string, unknown>
    const { error: memberError } = await this.client()
      .from('institution_members')
      .insert({ institution_id: institution.id, user_id: profile.id, role: 'owner' })
    if (memberError) throw new InternalServerErrorException(memberError.message)
    await this.audit.log(profile.id, 'institution.create', 'institution', String(institution.id), { name })
    return { id: institution.id, name: institution.name, slug: institution.slug, myRole: 'owner', memberCount: 1 }
  }

  async join(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const code = requireString(body.code, 'code', 4, 24).toUpperCase()
    const { data: invite, error } = await this.client()
      .from('institution_invites')
      .select('institution_id, role, expires_at')
      .eq('code', code)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!invite) throw new NotFoundException('Invalid institution code')
    const row = invite as Record<string, unknown>
    if (row.expires_at && Date.parse(String(row.expires_at)) <= Date.now()) throw new BadRequestException('Code expired')
    const { error: insertError } = await this.client()
      .from('institution_members')
      .insert({ institution_id: row.institution_id, user_id: profile.id, role: row.role })
    if (insertError && !insertError.message.includes('duplicate')) {
      throw new InternalServerErrorException(insertError.message)
    }
    return { joined: true, institutionId: row.institution_id, role: row.role }
  }

  async createInvite(user: AuthUser, id: string, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    const membership = await this.membership(profile, id)
    if (membership.role !== 'owner' && membership.role !== 'teacher') throw new ForbiddenException('Only owner or teacher can invite')
    const input = isRecord(body) ? body : {}
    const role = input.role === 'teacher' ? 'teacher' : 'student'
    const days = optionalInt(input.expiresInDays, 'expiresInDays', 1, 365) ?? 30
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString()
    const code = randomCode(8)
    const { data, error } = await this.client()
      .from('institution_invites')
      .insert({ institution_id: id, code, role, expires_at: expiresAt })
      .select('id, code, role, expires_at, created_at')
      .single()
    if (error) throw new InternalServerErrorException(error.message)
    await this.audit.log(profile.id, 'institution.invite.create', 'institution', id, { role, code })
    return data
  }

  async members(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    await this.membership(profile, id)
    return this.memberSummaries(id)
  }

  async overview(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    await this.membership(profile, id)
    const members = await this.memberSummaries(id)
    const activeThisWeek = members.filter((member) => member.weeklyXp > 0).length
    const avgReadiness = members.length > 0
      ? Math.round((members.reduce((sum, member) => sum + member.readiness, 0) / members.length) * 100) / 100
      : 0
    const weeklyXp = members.reduce((sum, member) => sum + member.weeklyXp, 0)
    const topMembers = [...members].sort((a, b) => b.weeklyXp - a.weeklyXp || b.totalXp - a.totalXp).slice(0, 10)
    return {
      institutionId: id,
      memberCount: members.length,
      activeThisWeek,
      avgReadiness,
      weeklyXp,
      topMembers,
    }
  }

  async leaderboard(user: AuthUser, id: string, query: Record<string, unknown>) {
    const profile = await this.content.ensureProfile(user)
    await this.membership(profile, id)
    const period = query.period === 'all' ? 'all' : 'weekly'
    const limit = optionalInt(query.limit, 'limit', 1, 200) ?? 50
    const members = await this.memberSummaries(id)
    const rows = members
      .map((member) => ({
        userId: member.userId,
        name: member.name,
        role: member.role,
        xp: period === 'weekly' ? member.weeklyXp : member.totalXp,
        totalXp: member.totalXp,
        level: member.level,
        streak: member.streak,
        readiness: member.readiness,
        isMe: member.userId === profile.id,
      }))
      .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name))
      .slice(0, limit)
      .map((row, index) => ({ rank: index + 1, ...row }))
    return { institutionId: id, period, rows }
  }

  async leave(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    const membership = await this.membership(profile, id)
    if (membership.role === 'owner') throw new BadRequestException('Owner cannot leave; transfer or delete institution')
    const { error } = await this.client()
      .from('institution_members')
      .delete()
      .eq('institution_id', id)
      .eq('user_id', profile.id)
    if (error) throw new InternalServerErrorException(error.message)
    return { ok: true }
  }
}
