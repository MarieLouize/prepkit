import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import { NotificationsService } from '../notifications/notifications.service'
import type { AuthUser } from '../auth/auth.types'
import type { QuestionRow } from '../common/rows'
import { isRecord, isSubjectCode, normalizeChoice, optionalInt, requireString } from '../common/validation'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

@Injectable()
export class ChallengesService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  private requireUuid(id: string): string {
    if (!UUID_RE.test(id)) throw new BadRequestException('Invalid challenge id')
    return id
  }

  private async fetchChallenge(id: string): Promise<Record<string, unknown>> {
    const { data, error } = await this.client().from('challenges').select('*').eq('id', id).maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new NotFoundException('Challenge not found')
    return data as Record<string, unknown>
  }

  private async awardGems(userId: string, amount: number, reason: string, refId: string) {
    if (amount <= 0) return
    const { error } = await this.client().rpc('award_gems', {
      p_user_id: userId,
      p_amount: amount,
      p_reason: reason,
      p_ref_id: refId,
    })
    if (error) throw new InternalServerErrorException(error.message)
  }

  private async spendGems(userId: string, amount: number, reason: string, refId: string) {
    if (amount <= 0) return
    const { error } = await this.client().rpc('spend_gems', {
      p_user_id: userId,
      p_amount: amount,
      p_reason: reason,
      p_ref_id: refId,
    })
    if (error) {
      if ((error.message ?? '').includes('INSUFFICIENT_GEMS')) {
        throw new HttpException(
          { statusCode: HttpStatus.PAYMENT_REQUIRED, code: 'INSUFFICIENT_GEMS', message: 'Not enough gems for this wager' },
          HttpStatus.PAYMENT_REQUIRED,
        )
      }
      throw new InternalServerErrorException(error.message)
    }
  }

  private async expireStale() {
    const nowIso = new Date().toISOString()
    const { data, error } = await this.client()
      .from('challenges')
      .select('*')
      .in('status', ['open', 'active'])
      .lt('expires_at', nowIso)
    if (error) throw new InternalServerErrorException(error.message)
    for (const raw of (data ?? []) as Array<Record<string, unknown>>) {
      const id = String(raw.id)
      const wager = Number(raw.wager_gems ?? 0)
      if (wager > 0) {
        await this.awardGems(String(raw.creator_id), wager, 'clash_refund', `challenge:${id}:refund:creator`)
        if (raw.opponent_id) {
          await this.awardGems(String(raw.opponent_id), wager, 'clash_refund', `challenge:${id}:refund:opponent`)
        }
      }
      await this.client().from('challenges').update({ status: 'expired', settled_at: nowIso }).eq('id', id)
    }
  }

  private summarize(raw: Record<string, unknown>, viewerId: string) {
    return {
      id: raw.id,
      creatorId: raw.creator_id,
      opponentId: raw.opponent_id,
      subject: raw.subject,
      topicId: raw.topic_id,
      questionCount: Array.isArray(raw.question_ids) ? raw.question_ids.length : 0,
      wagerGems: raw.wager_gems,
      status: raw.status,
      creatorScore: raw.creator_score,
      opponentScore: raw.opponent_score,
      winnerId: raw.winner_id,
      expiresAt: raw.expires_at,
      settledAt: raw.settled_at,
      createdAt: raw.created_at,
      isCreator: raw.creator_id === viewerId,
      isOpponent: raw.opponent_id === viewerId,
      canSubmit:
        ['open', 'active'].includes(String(raw.status)) &&
        (raw.creator_id === viewerId || raw.opponent_id === viewerId) &&
        (raw.creator_id === viewerId
          ? raw.creator_submitted_at === null
          : raw.opponent_id === viewerId && raw.opponent_submitted_at === null),
    }
  }

  async list(user: AuthUser) {
    const profile = await this.content.ensureProfile(user)
    await this.expireStale()
    const { data, error } = await this.client()
      .from('challenges')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)
    if (error) throw new InternalServerErrorException(error.message)
    const rows = ((data ?? []) as Array<Record<string, unknown>>).filter((row) =>
      row.status === 'open' || row.creator_id === profile.id || row.opponent_id === profile.id,
    )
    return rows.slice(0, 30).map((row) => this.summarize(row, profile.id))
  }

  async get(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    this.requireUuid(id)
    await this.expireStale()
    const challenge = await this.fetchChallenge(id)
    const isParticipant =
      challenge.creator_id === profile.id || challenge.opponent_id === profile.id
    if (!isParticipant && challenge.status !== 'open') throw new NotFoundException('Challenge not found')
    const questionIds = (challenge.question_ids as string[]) ?? []
    const questions = isParticipant ? await this.content.getQuestionsByIds(questionIds) : []
    return {
      ...this.summarize(challenge, profile.id),
      questions: questions.map((row) => this.content.sanitizeQuestion(row)),
    }
  }

  async create(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const subject = requireString(body.subject, 'subject', 2, 10).toUpperCase()
    if (!isSubjectCode(subject)) throw new BadRequestException('Unknown subject')
    const topicId = typeof body.topicId === 'string' && body.topicId.trim() ? body.topicId.trim() : null
    const questionCount = optionalInt(body.questionCount, 'questionCount', 5, 20) ?? 10
    const wagerGems = optionalInt(body.wagerGems, 'wagerGems', 0, 10_000) ?? 0
    const questionIds = await this.content.pickChallengeQuestionIds(subject, topicId, questionCount)
    if (questionIds.length < 5) throw new BadRequestException('Not enough questions for this challenge')
    const challengeId = randomUUID()
    const { error } = await this.client()
      .from('challenges')
      .insert({
        id: challengeId,
        creator_id: profile.id,
        subject,
        topic_id: topicId,
        question_ids: questionIds,
        wager_gems: wagerGems,
        status: 'open',
      })
    if (error) throw new InternalServerErrorException(error.message)
    try {
      await this.spendGems(profile.id, wagerGems, 'clash_wager', `challenge:${challengeId}:creator`)
    } catch (spendError) {
      await this.client().from('challenges').delete().eq('id', challengeId)
      throw spendError
    }
    const challenge = await this.fetchChallenge(challengeId)
    const questions = await this.content.getQuestionsByIds(questionIds)
    return {
      ...this.summarize(challenge, profile.id),
      questions: questions.map((row) => this.content.sanitizeQuestion(row)),
    }
  }

  async accept(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    this.requireUuid(id)
    await this.expireStale()
    const challenge = await this.fetchChallenge(id)
    if (challenge.creator_id === profile.id) throw new BadRequestException('You cannot accept your own challenge')
    if (challenge.status !== 'open') throw new ConflictException('Challenge is not open')
    const wager = Number(challenge.wager_gems ?? 0)
    await this.spendGems(profile.id, wager, 'clash_wager', `challenge:${id}:opponent`)
    const { error } = await this.client()
      .from('challenges')
      .update({ opponent_id: profile.id, status: 'active' })
      .eq('id', id)
      .eq('status', 'open')
    if (error) throw new InternalServerErrorException(error.message)
    await this.notifications.create(
      String(challenge.creator_id),
      'clash',
      'Your challenge was accepted',
      'Your topic clash is ready. Submit your answers before it expires.',
      { challengeId: id },
    )
    const updated = await this.fetchChallenge(id)
    const questions = await this.content.getQuestionsByIds((updated.question_ids as string[]) ?? [])
    return {
      ...this.summarize(updated, profile.id),
      questions: questions.map((row) => this.content.sanitizeQuestion(row)),
    }
  }

  async submit(user: AuthUser, id: string, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    this.requireUuid(id)
    await this.expireStale()
    const challenge = await this.fetchChallenge(id)
    const isCreator = challenge.creator_id === profile.id
    const isOpponent = challenge.opponent_id === profile.id
    if (!isCreator && !isOpponent) throw new NotFoundException('Challenge not found')
    if (!['open', 'active'].includes(String(challenge.status))) throw new ConflictException('Challenge is closed')
    if (isCreator && challenge.creator_submitted_at) return this.summarize(challenge, profile.id)
    if (isOpponent && challenge.opponent_submitted_at) return this.summarize(challenge, profile.id)
    if (!isRecord(body) || !Array.isArray(body.answers)) throw new BadRequestException('answers must be an array')
    const questionIds = (challenge.question_ids as string[]) ?? []
    const allowed = new Set(questionIds)
    const answerMap = new Map<string, string | null>()
    for (const [index, raw] of body.answers.entries()) {
      if (!isRecord(raw)) throw new BadRequestException(`answers[${index}] must be an object`)
      const questionId = requireString(raw.questionId, `answers[${index}].questionId`, 1, 200)
      if (!allowed.has(questionId)) throw new BadRequestException('Question is not part of this challenge')
      if (answerMap.has(questionId)) throw new BadRequestException('Duplicate answer')
      answerMap.set(questionId, normalizeChoice(raw.chosen, `answers[${index}].chosen`))
    }
    const questions = await this.content.getQuestionsByIds(questionIds)
    const questionMap = new Map(questions.map((row) => [row.id, row]))
    let score = 0
    for (const questionId of questionIds) {
      const question = questionMap.get(questionId)
      if (question && answerMap.get(questionId) === question.answer) score += 1
    }
    const nowIso = new Date().toISOString()
    const patch = isCreator
      ? { creator_score: score, creator_submitted_at: nowIso }
      : { opponent_score: score, opponent_submitted_at: nowIso }
    const { error } = await this.client().from('challenges').update(patch).eq('id', id)
    if (error) throw new InternalServerErrorException(error.message)
    const updated = await this.fetchChallenge(id)
    if (updated.creator_submitted_at && updated.opponent_submitted_at) {
      await this.settle(updated)
    }
    return this.summarize(await this.fetchChallenge(id), profile.id)
  }

  private async settle(challenge: Record<string, unknown>) {
    const id = String(challenge.id)
    const creatorScore = Number(challenge.creator_score ?? 0)
    const opponentScore = Number(challenge.opponent_score ?? 0)
    const wager = Number(challenge.wager_gems ?? 0)
    const creatorId = String(challenge.creator_id)
    const opponentId = String(challenge.opponent_id)
    let winnerId: string | null = null
    if (creatorScore > opponentScore) winnerId = creatorId
    else if (opponentScore > creatorScore) winnerId = opponentId
    if (wager > 0) {
      if (winnerId) {
        await this.awardGems(winnerId, wager * 2, 'clash_win', `challenge:${id}:win`)
      } else {
        await this.awardGems(creatorId, wager, 'clash_refund', `challenge:${id}:refund:creator`)
        await this.awardGems(opponentId, wager, 'clash_refund', `challenge:${id}:refund:opponent`)
      }
    }
    await this.client()
      .from('challenges')
      .update({ status: 'completed', winner_id: winnerId, settled_at: new Date().toISOString() })
      .eq('id', id)
    const message = winnerId ? `Winner: ${winnerId === creatorId ? 'creator' : 'opponent'} (${Math.max(creatorScore, opponentScore)}/${challenge.question_ids ? (challenge.question_ids as string[]).length : 0})` : `Tie ${creatorScore}-${opponentScore}`
    await this.notifications.create(creatorId, 'clash', 'Challenge settled', message, { challengeId: id, winnerId })
    await this.notifications.create(opponentId, 'clash', 'Challenge settled', message, { challengeId: id, winnerId })
  }

  async cancel(user: AuthUser, id: string) {
    const profile = await this.content.ensureProfile(user)
    this.requireUuid(id)
    const challenge = await this.fetchChallenge(id)
    if (challenge.creator_id !== profile.id) throw new BadRequestException('Only the creator can cancel')
    if (challenge.status !== 'open') throw new ConflictException('Only open challenges can be cancelled')
    const wager = Number(challenge.wager_gems ?? 0)
    await this.awardGems(profile.id, wager, 'clash_refund', `challenge:${id}:cancel:creator`)
    const { error } = await this.client()
      .from('challenges')
      .update({ status: 'cancelled', settled_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw new InternalServerErrorException(error.message)
    return { ok: true }
  }
}
