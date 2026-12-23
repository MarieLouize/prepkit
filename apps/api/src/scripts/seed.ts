import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { getConfig, loadEnv } from '../config'

interface SyllabusTopicLike {
  id: string
  code: string
  title: string
  subtopics: unknown
  learningObjectives: unknown
  appearance: { yieldPct: number; weightedYieldPct: number; totalQuestions: number }
}

interface SyllabusLike {
  subject: string
  topics: SyllabusTopicLike[]
}

interface QuestionLike {
  id: string
  subject: string
  year: number
  topicId: string
  stem: string
  options: Record<string, string>
  answer: string
  explanation?: string
  context?: string
  topics?: string[]
  source?: Record<string, unknown>
}

async function main() {
  loadEnv()
  const config = getConfig()
  const supabase = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const candidates = [
    resolve(process.cwd(), '../web/src/data/jamb/index.ts'),
    resolve(process.cwd(), 'apps/web/src/data/jamb/index.ts'),
    resolve(__dirname, '../../../web/src/data/jamb/index.ts'),
  ]
  const dataPath = candidates.find((candidate) => existsSync(candidate))
  if (!dataPath) throw new Error('Could not locate apps/web/src/data/jamb/index.ts')
  const mod = (await import(pathToFileURL(resolve(dataPath)).href)) as {
    jambSyllabus: Record<string, SyllabusLike>
    jambQuestions: QuestionLike[]
  }
  const topics = Object.values(mod.jambSyllabus).flatMap((syllabus) =>
    syllabus.topics.map((topic) => ({
      id: topic.id,
      subject: syllabus.subject,
      code: topic.code,
      title: topic.title,
      subtopics: topic.subtopics,
      learning_objectives: topic.learningObjectives,
      appearance: topic.appearance,
      yield_pct: topic.appearance.yieldPct,
      weighted_yield_pct: topic.appearance.weightedYieldPct,
      total_questions: topic.appearance.totalQuestions,
    })),
  )
  console.log(`Seeding ${topics.length} topics...`)
  for (let i = 0; i < topics.length; i += 200) {
    const batch = topics.slice(i, i + 200)
    const { error } = await supabase.from('jamb_topics').upsert(batch, { onConflict: 'id' })
    if (error) throw new Error(`topic seed failed: ${error.message}`)
  }
  const questions = mod.jambQuestions.map((question) => ({
    id: question.id,
    subject: question.subject,
    year: question.year,
    topic_id: question.topicId,
    stem: question.stem,
    options: question.options,
    answer: question.answer,
    explanation: question.explanation ?? null,
    context: question.context ?? null,
    topics: question.topics ?? [],
    source: question.source ?? {},
  }))
  console.log(`Seeding ${questions.length} questions...`)
  for (let i = 0; i < questions.length; i += 250) {
    const batch = questions.slice(i, i + 250)
    const { error } = await supabase.from('jamb_questions').upsert(batch, { onConflict: 'id' })
    if (error) throw new Error(`question seed failed at ${i}: ${error.message}`)
    if (i % 1000 === 0) console.log(`  ${Math.min(i + batch.length, questions.length)}/${questions.length}`)
  }
  console.log('Seed complete.')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
