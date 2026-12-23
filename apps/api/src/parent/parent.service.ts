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
import { ProgressService } from '../progress/progress.service'
import { NotificationsService } from '../notifications/notifications.service'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow } from '../common/rows'
import { isPremiumProfile } from '../common/entitlements'
import { isRecord, optionalInt, requireString } from '../common/validation'
import { randomCode } from '../common/time'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

@Injectable()
export class ParentService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(ProgressService) private readonly progress: ProgressService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  async createInvite(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isPremiumProfile(profile)) {
      throw new HttpException(
        { statusCode: HttpStatus.PAYMENT_REQUIRED, code: 'PREMIUM_REQUIRED', message: 'Parent access is part of PrepKit Premium.' },
        HttpStatus.PAYMENT_REQUIRED,
      )
    }
    const input = isRecord(body) ? body : {}
    const days = optionalInt(input.expiresInDays, 'expiresInDays', 1, 365) ?? 30
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString()
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = randomCode(8)
      const { data, error } = await this.client()
        .from('parent_invites')
        .insert({ student_id: profile.id, code, expires_at: expiresAt })
        .select('id, code, expires_at, created_at')
        .single()
      if (!error && data) {
        return { id: data.id, code: data.code, expiresAt: data.expires_at, createdAt: data.created_at }
      }
      if (error && error.code !== '23505') throw new InternalServerErrorException(error.message)
    }
    throw new InternalServerErrorException('Could not create parent invite')
  }

  async studentStatus(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const [invitesResult, linksResult] = await Promise.all([
      this.client()
        .from('parent_invites')
        .select('id, code, expires_at, created_at')
        .eq('student_id', profile.id)
        .is('revoked_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false }),
      this.client()
        .from('parent_links')
        .select('id, parent_id, status, linked_at')
        .eq('student_id', profile.id)
        .eq('status', 'active'),
    ])
    if (invitesResult.error) throw new InternalServerErrorException(invitesResult.error.message)
    if (linksResult.error) throw new InternalServerErrorException(linksResult.error.message)
    const links = (linksResult.data ?? []) as Array<Record<string, unknown>>
    const parentIds = links.map((link) => String(link.parent_id))
    const parents = parentIds.length > 0
      ? (await this.client().from('profiles').select('id, name, email').in('id', parentIds)).data ?? []
      : []
    const parentMap = new Map((parents as Array<Record<string, unknown>>).map((row) => [String(row.id), row]))
    return {
      invites: invitesResult.data ?? [],
      linkedParents: links.map((link) => ({
        linkId: link.id,
        parentId: link.parent_id,
        name: parentMap.get(String(link.parent_id))?.name ?? 'Parent',
        email: parentMap.get(String(link.parent_id))?.email ?? null,
        linkedAt: link.linked_at,
      })),
    }
  }

  async redeem(user: AuthUser, body: unknown) {
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const profile = await this.content.ensureProfile(user)
    const code = requireString(body.code, 'code', 4, 20).toUpperCase()
    const { data: invite, error } = await this.client()
      .from('parent_invites')
      .select('*')
      .eq('code', code)
      .is('revoked_at', null)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!invite) throw new NotFoundException('Invalid or expired parent code')
    const inviteRow = invite as Record<string, unknown>
    if (inviteRow.expires_at && Date.parse(String(inviteRow.expires_at)) <= Date.now()) {
      throw new BadRequestException('Parent code has expired')
    }
    if (inviteRow.student_id === profile.id) throw new BadRequestException('You cannot link your own account')
    const { error: upsertError } = await this.client()
      .from('parent_links')
      .upsert(
        {
          parent_id: profile.id,
          student_id: inviteRow.student_id,
          invite_code: code,
          status: 'active',
          linked_at: new Date().toISOString(),
          revoked_at: null,
        },
        { onConflict: 'parent_id,student_id' },
      )
    if (upsertError) throw new InternalServerErrorException(upsertError.message)
    await this.client().from('profiles').update({ role: 'parent' }).eq('id', profile.id)
    await this.notifications.create(
      String(inviteRow.student_id),
      'parent',
      'Parent account linked',
      'A parent account now has read-only access to your progress.',
      { parentId: profile.id },
    )
    return { linked: true, studentId: inviteRow.student_id }
  }

  async children(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const { data, error } = await this.client()
      .from('parent_links')
      .select('id, student_id, linked_at')
      .eq('parent_id', profile.id)
      .eq('status', 'active')
    if (error) throw new InternalServerErrorException(error.message)
    const links = (data ?? []) as Array<Record<string, unknown>>
    const ids = links.map((link) => String(link.student_id))
    if (ids.length === 0) return []
    const { data: profiles, error: profileError } = await this.client()
      .from('profiles')
      .select('*')
      .in('id', ids)
    if (profileError) throw new InternalServerErrorException(profileError.message)
    const profileMap = new Map((profiles as ProfileRow[]).map((row) => [row.id, row]))
    const result = []
    for (const link of links) {
      const student = profileMap.get(String(link.student_id))
      if (!student) continue
      const readiness = await this.progress.computeReadiness(student)
      result.push({
        linkId: link.id,
        studentId: student.id,
        name: student.name || 'Candidate',
        examYear: student.exam_year,
        state: student.state,
        targetCourse: student.target_course,
        targetScore: student.target_score,
        streak: student.streak,
        xp: student.xp,
        readiness: readiness.score,
        lastActiveDate: student.last_active_date,
        linkedAt: link.linked_at,
      })
    }
    return result
  }

  private async requireActiveLink(parentId: string, studentId: string) {
    if (!UUID_RE.test(studentId)) throw new BadRequestException('Invalid student id')
    const { data, error } = await this.client()
      .from('parent_links')
      .select('*')
      .eq('parent_id', parentId)
      .eq('student_id', studentId)
      .eq('status', 'active')
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new ForbiddenException('No active parent link for this candidate')
    return data
  }

  async childDetail(user: AuthUser, studentId: string) {
    const profile = await this.content.ensureProfile(user)
    await this.requireActiveLink(profile.id, studentId)
    const { data: studentData, error } = await this.client()
      .from('profiles')
      .select('*')
      .eq('id', studentId)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!studentData) throw new NotFoundException('Candidate not found')
    const student = studentData as ProfileRow
    const progress = await this.progress.getProgress(student)
    return { student: this.progress.profileSummary(student), progress }
  }

  async revokeLink(user: AuthUser, linkId: string) {
    const profile = await this.content.ensureProfile(user)
    if (!UUID_RE.test(linkId)) throw new BadRequestException('Invalid link id')
    const { data: link, error } = await this.client()
      .from('parent_links')
      .select('parent_id, student_id')
      .eq('id', linkId)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!link) throw new NotFoundException('Link not found')
    const row = link as Record<string, unknown>
    if (row.parent_id !== profile.id && row.student_id !== profile.id) throw new ForbiddenException('Not your link')
    const { error: updateError } = await this.client()
      .from('parent_links')
      .update({ status: 'revoked', revoked_at: new Date().toISOString() })
      .eq('id', linkId)
    if (updateError) throw new InternalServerErrorException(updateError.message)
    return { ok: true }
  }

  async revokeInvite(user: AuthUser, inviteId: string) {
    const profile = await this.content.ensureProfile(user)
    if (!UUID_RE.test(inviteId)) throw new BadRequestException('Invalid invite id')
    const { data: invite, error } = await this.client()
      .from('parent_invites')
      .select('student_id')
      .eq('id', inviteId)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!invite) throw new NotFoundException('Invite not found')
    if ((invite as Record<string, unknown>).student_id !== profile.id) throw new ForbiddenException('Not your invite')
    const { error: updateError } = await this.client()
      .from('parent_invites')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', inviteId)
    if (updateError) throw new InternalServerErrorException(updateError.message)
    return { ok: true }
  }
}
