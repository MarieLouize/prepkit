import { Inject, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common'
import { createHash } from 'node:crypto'
import { SupabaseService } from '../supabase/supabase.service'
import type { AuthUser } from '../auth/auth.types'
import type { ProfileRow, QuestionRow, TopicRow } from '../common/rows'

interface QuestionMetaRow {
  id: string
  subject: string
  topic_id: string
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = out[i]!
    out[i] = out[j]!
    out[j] = tmp
  }
  return out
}

@Injectable()
export class ContentService {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  private client() {
    return this.supabase.admin
  }

  async ensureProfile(user: AuthUser): Promise<ProfileRow> {
    const existing = await this.getProfile(user.id)
    if (existing) return existing
    const meta = user.userMetadata ?? {}
    const fullName = typeof meta.full_name === 'string' ? meta.full_name : typeof meta.name === 'string' ? meta.name : ''
    const email = user.email ?? null
    const fallbackName = fullName || (email ? email.split('@')[0] ?? '' : '')
    const { data, error } = await this.client()
      .from('profiles')
      .insert({ id: user.id, email, name: fallbackName })
      .select('*')
      .single()
    if (error) {
      const retry = await this.getProfile(user.id)
      if (retry) return retry
      throw new InternalServerErrorException(error.message)
    }
    return data as ProfileRow
  }

  async getProfile(userId: string): Promise<ProfileRow | null> {
    const { data, error } = await this.client().from('profiles').select('*').eq('id', userId).maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    return (data as ProfileRow | null) ?? null
  }

  async listTopics(subjectCodes?: string[]): Promise<TopicRow[]> {
    const page = 1000
    let from = 0
    const all: TopicRow[] = []
    while (true) {
      let query = this.client()
        .from('jamb_topics')
        .select('*')
        .order('id', { ascending: true })
        .range(from, from + page - 1)
      if (subjectCodes && subjectCodes.length > 0) query = query.in('subject', subjectCodes)
      const { data, error } = await query
      if (error) throw new InternalServerErrorException(error.message)
      const rows = (data ?? []) as TopicRow[]
      all.push(...rows)
      if (rows.length < page) break
      from += page
    }
    return all
  }

  async getQuestionsByIds(ids: string[]): Promise<QuestionRow[]> {
    if (ids.length === 0) return []
    const rows: QuestionRow[] = []
    for (let i = 0; i < ids.length; i += 100) {
      const chunk = ids.slice(i, i + 100)
      const { data, error } = await this.client().from('jamb_questions').select('*').in('id', chunk)
      if (error) throw new InternalServerErrorException(error.message)
      rows.push(...((data ?? []) as QuestionRow[]))
    }
    const map = new Map(rows.map((row) => [row.id, row]))
    return ids.map((id) => map.get(id)).filter((row): row is QuestionRow => Boolean(row))
  }

  async getQuestionById(id: string): Promise<QuestionRow> {
    const { data, error } = await this.client().from('jamb_questions').select('*').eq('id', id).maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new NotFoundException('Question not found')
    return data as QuestionRow
  }

  private async fetchQuestionMeta(subjectCodes?: string[]): Promise<QuestionMetaRow[]> {
    const page = 1000
    let from = 0
    const all: QuestionMetaRow[] = []
    while (true) {
      let query = this.client()
        .from('jamb_questions')
        .select('id, subject, topic_id')
        .order('id', { ascending: true })
        .range(from, from + page - 1)
      if (subjectCodes && subjectCodes.length > 0) query = query.in('subject', subjectCodes)
      const { data, error } = await query
      if (error) throw new InternalServerErrorException(error.message)
      const rows = (data ?? []) as QuestionMetaRow[]
      all.push(...rows)
      if (rows.length < page) break
      from += page
    }
    return all
  }

  async pickQuestionIds(subject: string, count: number): Promise<string[]> {
    if (count <= 0) return []
    const [topics, meta] = await Promise.all([
      this.listTopics([subject]),
      this.fetchQuestionMeta([subject]),
    ])
    if (meta.length === 0) return []
    const byTopic = new Map<string, string[]>()
    for (const item of meta) {
      const list = byTopic.get(item.topic_id) ?? []
      list.push(item.id)
      byTopic.set(item.topic_id, list)
    }
    const topicMap = new Map(topics.map((topic) => [topic.id, topic]))
    const candidates = [...byTopic.entries()].map(([topicId, ids]) => {
      const topic = topicMap.get(topicId)
      const weight = topic && topic.weighted_yield_pct > 0
        ? topic.weighted_yield_pct
        : Math.max(1, topic?.total_questions ?? 1)
      return { topicId, ids: shuffle(ids), weight }
    })
    const target = Math.min(count, meta.length)
    const totalWeight = candidates.reduce((sum, item) => sum + item.weight, 0)
    const allocated = new Map<string, number>(candidates.map((item) => [item.topicId, 0]))
    let remaining = target
    while (remaining > 0) {
      let bestTopic: string | null = null
      let bestScore = Number.NEGATIVE_INFINITY
      for (const item of candidates) {
        const used = allocated.get(item.topicId) ?? 0
        if (used >= item.ids.length) continue
        const ideal = totalWeight > 0 ? (target * item.weight) / totalWeight : target / candidates.length
        const score = ideal - used
        if (score > bestScore) {
          bestScore = score
          bestTopic = item.topicId
        }
      }
      if (!bestTopic) break
      allocated.set(bestTopic, (allocated.get(bestTopic) ?? 0) + 1)
      remaining -= 1
    }
    const selected: string[] = []
    for (const item of candidates) {
      const n = allocated.get(item.topicId) ?? 0
      selected.push(...item.ids.slice(0, n))
    }
    return shuffle(selected)
  }

  async pickChallengeQuestionIds(subject: string, topicId: string | null, count: number): Promise<string[]> {
    const page = 1000
    let from = 0
    const ids: string[] = []
    while (true) {
      let query = this.client()
        .from('jamb_questions')
        .select('id')
        .eq('subject', subject)
        .order('id', { ascending: true })
        .range(from, from + page - 1)
      if (topicId) query = query.eq('topic_id', topicId)
      const { data, error } = await query
      if (error) throw new InternalServerErrorException(error.message)
      const rows = (data ?? []) as Array<{ id: string }>
      ids.push(...rows.map((row) => row.id))
      if (rows.length < page) break
      from += page
    }
    return shuffle(ids).slice(0, Math.max(0, count))
  }

  async getContentStatus() {
    const [topicsResult, questionsResult] = await Promise.all([
      this.client().from('jamb_topics').select('id', { count: 'exact', head: true }),
      this.client().from('jamb_questions').select('id', { count: 'exact', head: true }),
    ])
    if (topicsResult.error) throw new InternalServerErrorException(topicsResult.error.message)
    if (questionsResult.error) throw new InternalServerErrorException(questionsResult.error.message)
    const topics = topicsResult.count ?? 0
    const questions = questionsResult.count ?? 0
    const checksum = createHash('sha1').update(`2027/2026:${topics}:${questions}`).digest('hex')
    return { edition: '2027/2026', topics, questions, checksum }
  }

  async listPacks(subjectCodes?: string[]) {
    let query = this.client()
      .from('content_packs')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
    if (subjectCodes && subjectCodes.length > 0) query = query.in('subject', subjectCodes)
    const { data, error } = await query
    if (error) throw new InternalServerErrorException(error.message)
    return (data ?? []) as Array<Record<string, unknown>>
  }

  async latestPack(subject: string, tier: string) {
    const { data, error } = await this.client()
      .from('content_packs')
      .select('*')
      .eq('subject', subject)
      .eq('tier', tier)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new NotFoundException('Content pack not found')
    return data as Record<string, unknown>
  }

  async pickDailyQuestionIds(subjects: string[], date: string, count: number): Promise<string[]> {
    const meta = await this.fetchQuestionMeta(subjects)
    if (meta.length === 0) return []
    const scored = meta.map((item) => ({
      id: item.id,
      hash: createHash('md5').update(`${date}:${item.id}`).digest('hex'),
    }))
    scored.sort((a, b) => a.hash.localeCompare(b.hash))
    return scored.slice(0, count).map((item) => item.id)
  }

  sanitizeQuestion(row: QuestionRow) {
    return {
      id: row.id,
      subject: row.subject,
      year: row.year,
      topicId: row.topic_id,
      stem: row.stem,
      options: row.options,
      context: row.context,
    }
  }

  fullQuestion(row: QuestionRow) {
    return {
      id: row.id,
      subject: row.subject,
      year: row.year,
      topicId: row.topic_id,
      stem: row.stem,
      options: row.options,
      answer: row.answer,
      explanation: row.explanation,
      context: row.context,
      topics: row.topics,
      source: row.source,
    }
  }
  async publicProfile(username: string) {
    const slug = (value: string) =>
      value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
    const target = slug(username)
    if (!target) throw new NotFoundException('Profile not found')
    const { data, error } = await this.client()
      .from('profiles')
      .select('id, name, state, exam_year, subjects, xp, gems, streak, readiness, role, school')
      .limit(2000)
    if (error) throw new InternalServerErrorException(error.message)
    const rows = (data ?? []) as Array<Record<string, unknown>>
    const profile = rows.find((row) => slug(String(row.name ?? '')) === target)
    if (!profile) throw new NotFoundException('Profile not found')
    const userId = String(profile.id)
    const awarded = await this.client()
      .from('user_achievements')
      .select('achievement_id, awarded_at')
      .eq('user_id', userId)
    if (awarded.error) throw new InternalServerErrorException(awarded.error.message)
    const awardedRows = (awarded.data ?? []) as Array<{ achievement_id: string; awarded_at: string }>
    const ids = awardedRows.map((row) => row.achievement_id)
    const defs = ids.length > 0
      ? await this.client().from('achievements').select('id, title, icon, category').in('id', ids)
      : { data: [], error: null }
    if (defs.error) throw new InternalServerErrorException(defs.error.message)
    const defMap = new Map(
      ((defs.data ?? []) as Array<Record<string, unknown>>).map((row) => [String(row.id), row]),
    )
    return {
      id: userId,
      name: String(profile.name ?? 'Scholar'),
      state: String(profile.state ?? ''),
      examYear: Number(profile.exam_year ?? 2027),
      subjects: Array.isArray(profile.subjects) ? profile.subjects : [],
      xp: Number(profile.xp ?? 0),
      gems: Number(profile.gems ?? 0),
      streak: Number(profile.streak ?? 0),
      readiness: Number(profile.readiness ?? 0),
      school: String(profile.school ?? ''),
      achievements: awardedRows.map((row) => {
        const def = defMap.get(row.achievement_id)
        return {
          id: row.achievement_id,
          title: String(def?.title ?? row.achievement_id),
          icon: def?.icon ?? null,
          category: String(def?.category ?? 'progress'),
          awardedAt: row.awarded_at,
        }
      }),
    }
  }

  async practiceQuestions(
    subject: string,
    options: { topicId?: string; year?: number; count?: number } = {},
  ) {
    const count = Math.min(100, Math.max(1, options.count ?? 10))
    let query = this.client().from('jamb_questions').select('*').eq('subject', subject)
    if (options.topicId) query = query.eq('topic_id', options.topicId)
    if (options.year) query = query.eq('year', options.year)
    const { data, error } = await query.limit(1000)
    if (error) throw new InternalServerErrorException(error.message)
    const rows = shuffle((data ?? []) as QuestionRow[])
    return rows.slice(0, count).map((row) => this.fullQuestion(row))
  }

  async publicTopics(subjectCodes?: string[]) {
    const rows = await this.listTopics(subjectCodes)
    return rows
      .map((row) => ({
        id: row.id,
        subject: row.subject,
        code: row.code,
        title: row.title,
        yieldPct: Number(row.yield_pct ?? 0),
        weightedYieldPct: Number(row.weighted_yield_pct ?? 0),
        totalQuestions: Number(row.total_questions ?? 0),
      }))
      .sort((a, b) => b.weightedYieldPct - a.weightedYieldPct || a.title.localeCompare(b.title))
  }

  async topicDetail(id: string) {
    const { data, error } = await this.client().from('jamb_topics').select('*').eq('id', id).maybeSingle()
    if (error) throw new InternalServerErrorException(error.message)
    if (!data) throw new NotFoundException('Topic not found')
    const row = data as TopicRow
    return {
      id: row.id,
      subject: row.subject,
      code: row.code,
      title: row.title,
      subtopics: row.subtopics ?? [],
      learningObjectives: row.learning_objectives ?? [],
      appearance: row.appearance ?? {},
      yieldPct: Number(row.yield_pct ?? 0),
      weightedYieldPct: Number(row.weighted_yield_pct ?? 0),
      totalQuestions: Number(row.total_questions ?? 0),
    }
  }

  async practiceYears(subject: string) {
    const { data, error } = await this.client()
      .from('jamb_questions')
      .select('year')
      .eq('subject', subject)
      .limit(10000)
    if (error) throw new InternalServerErrorException(error.message)
    const counts = new Map<number, number>()
    for (const row of (data ?? []) as Array<{ year: number }>) {
      counts.set(row.year, (counts.get(row.year) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([year, count]) => ({ year, count }))
  }

}
