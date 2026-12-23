import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import { ProgressService } from '../progress/progress.service'
import { NotificationsService } from '../notifications/notifications.service'
import { AchievementsService } from '../achievements/achievements.service'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow } from '../common/rows'
import {
  isAttemptMode,
  isRecord,
  normalizeChoice,
  normalizeTimestamp,
  optionalInt,
  optionalString,
  requireString,
} from '../common/validation'

@Injectable()
export class AttemptsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(ProgressService) private readonly progress: ProgressService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
    @Inject(AchievementsService) private readonly achievements: AchievementsService,
  ) {}

  normalizeAttempts(body: unknown) {
    if (!isRecord(body) || !Array.isArray(body.attempts)) {
      throw new BadRequestException('attempts must be an array')
    }
    if (body.attempts.length > 500) throw new BadRequestException('Too many attempts in one batch (max 500)')
    return body.attempts.map((raw, index) => {
      if (!isRecord(raw)) throw new BadRequestException(`attempts[${index}] must be an object`)
      const clientId = requireString(raw.clientId, `attempts[${index}].clientId`, 1, 200)
      const questionId = requireString(raw.questionId, `attempts[${index}].questionId`, 1, 200)
      const chosen = normalizeChoice(raw.chosen, `attempts[${index}].chosen`)
      const ms = optionalInt(raw.ms, `attempts[${index}].ms`, 0, 3_600_000) ?? 0
      const mode = raw.mode === undefined ? 'drill' : raw.mode
      if (!isAttemptMode(mode)) throw new BadRequestException(`attempts[${index}].mode is invalid`)
      const answeredAt = raw.answeredAt === undefined
        ? new Date().toISOString()
        : normalizeTimestamp(raw.answeredAt, `attempts[${index}].answeredAt`)
      const errorType = optionalString(raw.errorType, `attempts[${index}].errorType`, 60)
      const sessionRef = optionalString(raw.sessionRef, `attempts[${index}].sessionRef`, 200)
      return {
        client_id: clientId,
        question_id: questionId,
        chosen,
        ms,
        mode,
        answered_at: answeredAt,
        error_type: errorType ?? null,
        session_ref: sessionRef ?? null,
      }
    })
  }

  async sync(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    const attempts = this.normalizeAttempts(body)
    const { data, error } = await this.supabase.admin.rpc('sync_attempts', {
      p_user_id: profile.id,
      p_attempts: attempts,
    })
    if (error) {
      const message = error.message ?? 'Failed to sync attempts'
      if (message.includes('INVALID_') || message.includes('TOO_MANY') || message.includes('PROFILE_NOT_FOUND')) {
        throw new BadRequestException(message)
      }
      throw new InternalServerErrorException(message)
    }
    const updated = await this.content.getProfile(profile.id)
    if (!updated) throw new InternalServerErrorException('Profile missing after sync')
    const oldMilestone = Math.floor(profile.longest_streak / 7)
    const newMilestone = Math.floor(updated.longest_streak / 7)
    if (newMilestone > oldMilestone) {
      await this.notifications.create(
        updated.id,
        'streak',
        `Streak milestone: ${newMilestone * 7} days`,
        'You earned gems and a streak freeze for keeping the habit alive.',
        { milestone: newMilestone * 7, streak: updated.streak },
      )
    }
    await this.achievements.evaluate(updated as ProfileRow)
    const readiness = await this.progress.computeReadiness(updated as ProfileRow)
    const payload = isRecord(data) ? data : {}
    return {
      accepted: payload.accepted ?? 0,
      duplicates: payload.duplicates ?? [],
      rejected: payload.rejected ?? [],
      xpGained: payload.xpGained ?? 0,
      gemsGained: payload.gemsGained ?? 0,
      affectedTopics: payload.affectedTopics ?? [],
      profile: this.progress.profileSummary(updated as ProfileRow, readiness.score),
    }
  }
}
