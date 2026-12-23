import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { MECHANICS, predictScore } from '@prepkit/shared'
import { SupabaseService } from '../supabase/supabase.service'
import { ContentService } from '../content/content.service'
import { AchievementsService } from '../achievements/achievements.service'
import type { AuthUser } from '../auth/auth.types'
import type { QuestionRow, SessionRow } from '../common/rows'
import {
  assertMockAccess,
  effectiveCountFor,
  isSubjectPreview,
} from '../common/entitlements'
import {
  normalizeChoice,
  optionalInt,
  isRecord,
  isSubjectCode,
  requireString,
} from '../common/validation'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface SubmitAnswer {
  questionId: string
  chosen: string | null
  ms: number
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

@Injectable()
export class SessionsService {
  constructor(
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
    @Inject(ContentService) private readonly content: ContentService,
    @Inject(AchievementsService) private readonly achievements: AchievementsService,
  ) {}

  private client() {
    return this.supabase.admin
  }

  private requireUuid(id: string): string {
    if (!UUID_RE.test(id)) throw new BadRequestException('Invalid session id')
    return id
  }

  private async fetchSession(userId: string, id: string): Promise<SessionRow | null> {
    this.requireUuid(id)
    const { data, error } = await this.client()
      .from('sessions')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    return (data as SessionRow | null) ?? null
  }

  effectiveCounts() {
    const counts = MECHANICS.session.mockCounts as unknown as Record<string, number> & { default: number }
    return { counts, fallback: counts.default }
  }

  countForSubject(subject: string): number {
    const { counts, fallback } = this.effectiveCounts()
    return counts[subject] ?? fallback
  }

  async create(user: AuthUser, body: unknown) {
    const profile = await this.content.ensureProfile(user)
    if (!isRecord(body)) throw new BadRequestException('body must be an object')
    const kind = body.kind
    if (kind !== 'diagnostic' && kind !== 'mock') throw new BadRequestException('kind must be diagnostic or mock')
    let subjectCodes: string[] = []
    if (body.subjectCodes !== undefined) {
      if (!Array.isArray(body.subjectCodes)) throw new BadRequestException('subjectCodes must be an array')
      subjectCodes = body.subjectCodes.filter((item): item is string => typeof item === 'string')
      if (subjectCodes.length !== body.subjectCodes.length) {
        throw new BadRequestException('subjectCodes must contain only subject codes')
      }
      if (!subjectCodes.every(isSubjectCode)) throw new BadRequestException('Unknown subject code')
      subjectCodes = [...new Set(subjectCodes)]
    }
    if (subjectCodes.length === 0) {
      if (kind === 'diagnostic') {
        const firstElective = profile.subjects.find((code) => code !== 'ENG')
        subjectCodes = [firstElective ?? profile.subjects[0] ?? 'BIO']
      } else {
        subjectCodes = profile.subjects.filter(isSubjectCode)
        if (subjectCodes.length === 0) throw new BadRequestException('Choose subjects before starting a mock')
      }
    }
    if (kind === 'diagnostic' && subjectCodes.length !== 1) {
      throw new BadRequestException('A diagnostic targets one subject at a time')
    }
    let usedPremiumCredits = false
    if (kind === 'mock') {
      const previewSubjects = subjectCodes.filter((subject) => isSubjectPreview(profile, subject))
      if (previewSubjects.length > 0) {
        if (profile.premium_mock_credits > 0) {
          usedPremiumCredits = true
        } else {
          assertMockAccess(profile, previewSubjects[0]!)
        }
      }
    }
    const preview = kind === 'diagnostic' && isSubjectPreview(profile, subjectCodes[0]!)
    const questionIds: string[] = []
    if (kind === 'diagnostic') {
      const subject = subjectCodes[0]!
      const count = effectiveCountFor(profile, subject, MECHANICS.session.diagnosticCount)
      const ids = await this.content.pickQuestionIds(subject, count)
      questionIds.push(...ids)
    } else {
      for (const subject of subjectCodes) {
        const ids = await this.content.pickQuestionIds(subject, this.countForSubject(subject))
        questionIds.push(...ids)
      }
    }
    if (questionIds.length === 0) throw new InternalServerErrorException('No questions are available for this session')
    const durationMinutes = kind === 'mock'
      ? subjectCodes.length * MECHANICS.session.mockMinutesPerSubject
      : null
    const { data, error } = await this.client()
      .from('sessions')
      .insert({
        user_id: profile.id,
        kind,
        subject_codes: subjectCodes,
        question_ids: questionIds,
        status: 'active',
        is_preview: preview,
        duration_minutes: durationMinutes,
      })
      .select('*')
      .single()
    if (error) throw new InternalServerErrorException(error.message)
    if (usedPremiumCredits) {
      await this.client()
        .from('profiles')
        .update({ premium_mock_credits: Math.max(0, profile.premium_mock_credits - 1) })
        .eq('id', profile.id)
    }
    const session = data as SessionRow
    const questions = await this.content.getQuestionsByIds(session.question_ids)
    return {
      id: session.id,
      kind: session.kind,
      subjectCodes: session.subject_codes,
      status: session.status,
      preview: session.is_preview,
      durationMinutes: session.duration_minutes,
      startedAt: session.started_at,
      questions: questions.map((row) => this.content.sanitizeQuestion(row)),
    }
  }

  async get(user: AuthUser, id: string) {
    const session = await this.fetchSession(user.id, id)
    if (!session) throw new NotFoundException('Session not found')
    if (session.status === 'submitted' && session.result) {
      return {
        id: session.id,
        kind: session.kind,
        subjectCodes: session.subject_codes,
        status: session.status,
        preview: session.is_preview,
        startedAt: session.started_at,
        submittedAt: session.submitted_at,
        durationMinutes: session.duration_minutes,
        result: session.result,
      }
    }
    const questions = await this.content.getQuestionsByIds(session.question_ids)
    return {
      id: session.id,
      kind: session.kind,
      subjectCodes: session.subject_codes,
      status: session.status,
      preview: session.is_preview,
      startedAt: session.started_at,
      durationMinutes: session.duration_minutes,
      questions: questions.map((row) => this.content.sanitizeQuestion(row)),
    }
  }

  async list(user: AuthUser, kind?: string) {
    let query = this.client()
      .from('sessions')
      .select('id, kind, subject_codes, status, is_preview, duration_minutes, started_at, submitted_at, score, predicted, percentile')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(50)
    if (kind) {
      if (kind !== 'diagnostic' && kind !== 'mock') throw new BadRequestException('kind must be diagnostic or mock')
      query = query.eq('kind', kind)
    }
    const { data, error } = await query
    if (error) throw new InternalServerErrorException(error.message)
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: row.id,
      kind: row.kind,
      subjectCodes: row.subject_codes,
      status: row.status,
      preview: Boolean(row.is_preview),
      durationMinutes: row.duration_minutes,
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      score: row.score === null ? null : Number(row.score),
      predicted: row.predicted === null ? null : Number(row.predicted),
      percentile: row.percentile,
    }))
  }

  private parseAnswers(body: unknown): SubmitAnswer[] {
    if (!isRecord(body) || !Array.isArray(body.answers)) {
      throw new BadRequestException('answers must be an array')
    }
    const seen = new Set<string>()
    return body.answers.map((raw, index) => {
      if (!isRecord(raw)) throw new BadRequestException(`answers[${index}] must be an object`)
      const questionId = requireString(raw.questionId, `answers[${index}].questionId`, 1, 200)
      if (seen.has(questionId)) throw new BadRequestException(`Duplicate answer for ${questionId}`)
      seen.add(questionId)
      const chosen = normalizeChoice(raw.chosen, `answers[${index}].chosen`)
      const ms = optionalInt(raw.ms, `answers[${index}].ms`, 0, 3_600_000) ?? 0
      return { questionId, chosen, ms }
    })
  }

  async submit(user: AuthUser, id: string, body: unknown) {
    const session = await this.fetchSession(user.id, id)
    if (!session) throw new NotFoundException('Session not found')
    if (session.status === 'submitted' && session.result) return session.result
    if (session.status !== 'active') throw new ConflictException('Session is not active')
    const answers = this.parseAnswers(body)
    const allowed = new Set(session.question_ids)
    for (const answer of answers) {
      if (!allowed.has(answer.questionId)) {
        throw new BadRequestException(`Question ${answer.questionId} is not part of this session`)
      }
    }
    const answerMap = new Map(answers.map((answer) => [answer.questionId, answer]))
    const questionRows = await this.content.getQuestionsByIds(session.question_ids)
    const questionMap = new Map(questionRows.map((row) => [row.id, row]))
    const questions = session.question_ids
      .map((qid) => questionMap.get(qid))
      .filter((row): row is QuestionRow => Boolean(row))
    const total = questions.length
    let correctTotal = 0
    let answeredTotal = 0
    const subjectStats = new Map<string, { subject: string; correct: number; total: number }>()
    const topicStats = new Map<string, { topicId: string; subject: string; correct: number; total: number }>()
    const review: Array<Record<string, unknown>> = []
    const attemptPayload: Array<Record<string, unknown>> = []
    const nowIso = new Date().toISOString()
    for (const question of questions) {
      const answer = answerMap.get(question.id)
      const chosen = answer?.chosen ?? null
      if (chosen !== null) answeredTotal += 1
      const correct = chosen !== null && chosen === question.answer
      if (correct) correctTotal += 1
      const subjectKey = question.subject
      const subjectEntry = subjectStats.get(subjectKey) ?? { subject: subjectKey, correct: 0, total: 0 }
      subjectEntry.total += 1
      if (correct) subjectEntry.correct += 1
      subjectStats.set(subjectKey, subjectEntry)
      const topicKey = `${question.subject}:${question.topic_id}`
      const topicEntry = topicStats.get(topicKey) ?? {
        topicId: question.topic_id,
        subject: question.subject,
        correct: 0,
        total: 0,
      }
      topicEntry.total += 1
      if (correct) topicEntry.correct += 1
      topicStats.set(topicKey, topicEntry)
      review.push({
        questionId: question.id,
        subject: question.subject,
        topicId: question.topic_id,
        stem: question.stem,
        options: question.options,
        answer: question.answer,
        explanation: question.explanation,
        context: question.context,
        chosen,
        correct,
      })
      if (chosen !== null) {
        attemptPayload.push({
          client_id: `${session.id}:${question.id}`,
          question_id: question.id,
          chosen,
          ms: answer?.ms ?? 0,
          mode: session.kind,
          answered_at: nowIso,
          session_ref: session.id,
        })
      }
    }
    let rewards = { xpGained: 0, gemsGained: 0 }
    if (attemptPayload.length > 0 && !session.is_preview) {
      const { data: syncData, error: syncError } = await this.client().rpc('sync_attempts', {
        p_user_id: session.user_id,
        p_attempts: attemptPayload,
      })
      if (syncError) throw new InternalServerErrorException(syncError.message)
      if (isRecord(syncData)) {
        rewards = {
          xpGained: typeof syncData.xpGained === 'number' ? syncData.xpGained : 0,
          gemsGained: typeof syncData.gemsGained === 'number' ? syncData.gemsGained : 0,
        }
      }
    }
    const overall = predictScore(correctTotal, total)
    const subjects = session.subject_codes.map((subject) => {
      const entry = subjectStats.get(subject) ?? { subject, correct: 0, total: 0 }
      const score = entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0
      return {
        subject,
        correct: entry.correct,
        total: entry.total,
        score,
        low: clamp(score - 6, 0, 100),
        high: clamp(score + 6, 0, 100),
      }
    })
    const predictedLow = session.kind === 'mock'
      ? subjects.reduce((sum, item) => sum + item.low, 0)
      : overall.low
    const predicted = session.kind === 'mock'
      ? subjects.reduce((sum, item) => sum + item.score, 0)
      : overall.predicted
    const predictedHigh = session.kind === 'mock'
      ? subjects.reduce((sum, item) => sum + item.high, 0)
      : overall.high
    const topics = [...topicStats.values()].map((item) => ({
      ...item,
      accuracy: item.total > 0 ? round2((item.correct / item.total) * 100) : 0,
    }))
    const weakTopics = [...topics].sort((a, b) => a.accuracy - b.accuracy).slice(0, 5)
    const breakdown = {
      overallPct: overall.percentage,
      subjects,
      topics,
      weakTopics,
    }
    const result = {
      sessionId: session.id,
      kind: session.kind,
      preview: session.is_preview,
      submittedAt: nowIso,
      correct: correctTotal,
      total,
      answered: answeredTotal,
      percentage: overall.percentage,
      predicted,
      predictedLow,
      predictedHigh,
      percentile: overall.percentile,
      topPercent: overall.topPercent,
      subjects,
      topics,
      weakTopics,
      review,
      rewards,
      ...(session.is_preview ? { premiumPriceNgn: MECHANICS.freemium.premiumPriceNgn } : {}),
    }
    const { error: updateError } = await this.client()
      .from('sessions')
      .update({
        status: 'submitted',
        submitted_at: nowIso,
        score: overall.percentage,
        predicted,
        percentile: overall.percentile,
        breakdown,
        result,
      })
      .eq('id', session.id)
      .eq('user_id', session.user_id)
      .eq('status', 'active')
    if (updateError) throw new InternalServerErrorException(updateError.message)
    if (!session.is_preview) await this.achievements.evaluateForUser(session.user_id)
    const saved = await this.fetchSession(session.user_id, session.id)
    if (saved?.result) return saved.result
    return result
  }
}
