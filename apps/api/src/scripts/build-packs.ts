import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { createClient } from '@supabase/supabase-js'
import { getConfig, loadEnv } from '../config'

interface TopicLike {
  id: string
  code: string
  title: string
  subtopics: unknown
  learningObjectives: unknown
  appearance: { weightedYieldPct: number; yieldPct: number; totalQuestions: number }
}

interface SyllabusLike {
  subject: string
  edition: string
  topics: TopicLike[]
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
  const outputDir = resolve(process.cwd(), process.env.PACK_OUTPUT_DIR || 'packs')
  mkdirSync(outputDir, { recursive: true })
  const bucket = process.env.SUPABASE_PACKS_BUCKET || 'content-packs'
  const edition = '2027/2026'
  const rows: Array<Record<string, unknown>> = []

  for (const [subject, syllabus] of Object.entries(mod.jambSyllabus)) {
    const subjectQuestions = mod.jambQuestions.filter((question) => question.subject === subject)
    for (const tier of ['lite', 'full'] as const) {
      const sortedTopics = [...syllabus.topics].sort((a, b) => b.appearance.weightedYieldPct - a.appearance.weightedYieldPct)
      const totalWeight = sortedTopics.reduce((sum, topic) => sum + topic.appearance.weightedYieldPct, 0)
      let selectedTopics = sortedTopics
      if (tier === 'lite') {
        const selected: TopicLike[] = []
        let cumulative = 0
        for (const topic of sortedTopics) {
          selected.push(topic)
          cumulative += topic.appearance.weightedYieldPct
          if (totalWeight > 0 && cumulative / totalWeight >= 0.7) break
        }
        selectedTopics = selected
      }
      const topicIds = new Set(selectedTopics.map((topic) => topic.id))
      const questions = subjectQuestions.filter((question) => topicIds.has(question.topicId))
      const pack = {
        subject,
        tier,
        edition,
        topics: selectedTopics.map((topic) => ({
          id: topic.id,
          code: topic.code,
          title: topic.title,
          subtopics: topic.subtopics,
          learningObjectives: topic.learningObjectives,
          appearance: topic.appearance,
        })),
        questions: questions.map((question) => ({
          id: question.id,
          subject: question.subject,
          year: question.year,
          topicId: question.topicId,
          stem: question.stem,
          options: question.options,
          answer: question.answer,
          explanation: question.explanation ?? null,
          context: question.context ?? null,
          topics: question.topics ?? [],
          source: question.source ?? {},
        })),
      }
      const json = JSON.stringify(pack)
      const compressed = gzipSync(Buffer.from(json, 'utf8'), { level: 9 })
      const checksum = createHash('sha256').update(compressed).digest('hex')
      const version = `${edition.replace('/', '.')}-${tier}-${checksum.slice(0, 8)}`
      const filename = `${subject.toLowerCase()}-${tier}-${version}.json.gz`
      const localPath = resolve(outputDir, filename)
      writeFileSync(localPath, compressed)
      const storagePath = `${subject.toLowerCase()}/${tier}/${version}.json.gz`
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(storagePath, compressed, { contentType: 'application/json', upsert: true })
      if (uploadError) throw new Error(`Storage upload failed (create bucket "${bucket}"): ${uploadError.message}`)
      const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(storagePath)
      const url = publicUrlData.publicUrl
      await supabase
        .from('content_packs')
        .update({ is_active: false })
        .eq('subject', subject)
        .eq('tier', tier)
      const { error: insertError } = await supabase.from('content_packs').insert({
        subject,
        tier,
        edition,
        version,
        bytes: compressed.byteLength,
        checksum,
        topics: selectedTopics.map((topic) => topic.id),
        question_count: questions.length,
        url,
        is_active: true,
      })
      if (insertError) throw new Error(`Pack row insert failed: ${insertError.message}`)
      rows.push({ subject, tier, version, questions: questions.length, bytes: compressed.byteLength, checksum, url })
      console.log(`${subject} ${tier}: ${questions.length} questions, ${(compressed.byteLength / 1024).toFixed(1)} KB`)
    }
  }
  console.log(JSON.stringify({ ok: true, packs: rows.length, outputDir }, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
