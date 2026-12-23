import { BadRequestException, Controller, Get, Inject, NotFoundException, Param, Post, Query, UseGuards } from '@nestjs/common'
import { SupabaseAuthGuard } from '../auth/auth.guard'
import { CurrentUser } from '../auth/current-user.decorator'
import type { AuthUser } from '../auth/auth.types'
import { ContentService } from './content.service'
import { ProgressService } from '../progress/progress.service'
import { SupabaseService } from '../supabase/supabase.service'
import { accessibleSubjectsForProfile, canFullyAccess, profileEntitlement } from '../common/entitlements'
import { isRecord, isSubjectCode, optionalString, requireString } from '../common/validation'

@Controller()
@UseGuards(SupabaseAuthGuard)
export class ContentController {
  constructor(
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(ProgressService) private readonly progress: ProgressService,
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
  ) {}

  @Get('content/status')
  async status() {
    return this.content.getContentStatus()
  }

  @Get('sync/state')
  async syncState(@CurrentUser() user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    const [readiness, contentStatus] = await Promise.all([
      this.progress.computeReadiness(profile),
      this.content.getContentStatus(),
    ])
    return {
      serverTime: new Date().toISOString(),
      content: contentStatus,
      profile: this.progress.profileSummary(profile, readiness.score),
    }
  }

  @Get('content/packs')
  async packs(@CurrentUser() user: AuthUser, @Query('subject') subject?: string, @Query('tier') tier?: string) {
    const profile = await this.content.ensureProfile(user)
    const allowed = accessibleSubjectsForProfile(profile)
    if (subject && !allowed.includes(subject as never)) {
      throw new BadRequestException('Subject is not included in your plan')
    }
    const packs = await this.content.listPacks(subject ? [subject] : allowed)
    return packs
      .filter((pack) => !tier || pack.tier === tier)
      .map((pack) => ({
        subject: pack.subject,
        tier: pack.tier,
        edition: pack.edition,
        version: pack.version,
        bytes: pack.bytes,
        checksum: pack.checksum,
        topics: pack.topics,
        questionCount: pack.question_count,
        url: pack.url,
        createdAt: pack.created_at,
      }))
  }

  @Get('content/packs/:subject/:tier')
  async pack(@CurrentUser() user: AuthUser, @Param('subject') subject: string, @Param('tier') tier: string) {
    if (tier !== 'lite' && tier !== 'full') throw new BadRequestException('tier must be lite or full')
    const profile = await this.content.ensureProfile(user)
    if (!canFullyAccess(profile, subject)) {
      throw new BadRequestException('Subject packs require PrepKit Premium; English is free')
    }
    const pack = await this.content.latestPack(subject, tier)
    if (!pack) throw new NotFoundException('Content pack not found')
    return {
      subject: pack.subject,
      tier: pack.tier,
      edition: pack.edition,
      version: pack.version,
      bytes: pack.bytes,
      checksum: pack.checksum,
      topics: pack.topics,
      questionCount: pack.question_count,
      url: pack.url,
      createdAt: pack.created_at,
    }
  }

  @Get('content/topics')
  async topics(@Query('subject') subject?: string) {
    if (subject && !isSubjectCode(subject)) throw new BadRequestException('subject is invalid')
    return this.content.publicTopics(subject ? [subject] : undefined)
  }

  @Get('content/topics/:id')
  topic(@Param('id') id: string) {
    return this.content.topicDetail(id)
  }

  @Get('practice/years')
  async practiceYears(@Query('subject') subject?: string) {
    if (!subject || !isSubjectCode(subject)) throw new BadRequestException('subject is required')
    return this.content.practiceYears(subject)
  }

  @Get('practice/questions')
  async practiceQuestions(
    @CurrentUser() user: AuthUser,
    @Query('subject') subject?: string,
    @Query('topicId') topicId?: string,
    @Query('year') year?: string,
    @Query('count') count?: string,
  ) {
    if (!subject || !isSubjectCode(subject)) throw new BadRequestException('subject is required')
    const profile = await this.content.ensureProfile(user)
    const requested = count ? Number(count) : 10
    const limit = Number.isFinite(requested) ? Math.max(1, Math.min(100, Math.floor(requested))) : 10
    const allowed = canFullyAccess(profile, subject) ? limit : Math.min(limit, 5)
    const parsedYear = year ? Number(year) : undefined
    if (parsedYear !== undefined && (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100)) {
      throw new BadRequestException('year is invalid')
    }
    return this.content.practiceQuestions(subject, {
      topicId: topicId?.trim() || undefined,
      year: parsedYear,
      count: allowed,
    })
  }

  @Post('questions/:id/report')
  async reportQuestion(@CurrentUser() user: AuthUser, @Param('id') id: string, body: unknown) {
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const reason = requireString(body.reason, 'reason', 1, 80)
    const message = optionalString(body.message, 'message', 2000) ?? null
    const profile = await this.content.ensureProfile(user)
    const question = await this.content.getQuestionById(id)
    const { data, error } = await this.supabase.admin
      .from('question_reports')
      .insert({ user_id: profile.id, question_id: question.id, reason, message })
      .select('id, status, created_at')
      .single()
    if (error) throw new BadRequestException(error.message)
    return { id: data.id, status: data.status, createdAt: data.created_at }
  }
}
