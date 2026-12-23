import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getConfig, loadEnv } from '../config'

async function fetchAllIds(
  supabase: SupabaseClient,
  table: 'jamb_topics' | 'jamb_questions',
): Promise<string[]> {
  const page = 1000
  let from = 0
  const ids: string[] = []
  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select('id')
      .order('id', { ascending: true })
      .range(from, from + page - 1)
    if (error) throw new Error(`${table} query failed: ${error.message}`)
    const rows = (data ?? []) as Array<{ id: string }>
    ids.push(...rows.map((row) => row.id))
    if (rows.length < page) break
    from += page
  }
  return ids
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
    jambSyllabus: Record<string, { topics: Array<{ id: string }> }>
    jambQuestions: Array<{ id: string; topicId: string; answer: string; options: Record<string, string> }>
  }
  const expectedTopicIds = new Set(
    Object.values(mod.jambSyllabus).flatMap((syllabus) => syllabus.topics.map((topic) => topic.id)),
  )
  const expectedQuestionIds = new Set(mod.jambQuestions.map((question) => question.id))
  for (const [index, question] of mod.jambQuestions.entries()) {
    if (!expectedTopicIds.has(question.topicId)) {
      throw new Error(`Local question ${question.id} references unknown topic ${question.topicId}`)
    }
    if (!(question.answer in question.options)) {
      throw new Error(`Local question ${index} has answer key missing from options`)
    }
  }
  const [remoteTopicIds, remoteQuestionIds] = await Promise.all([
    fetchAllIds(supabase, 'jamb_topics'),
    fetchAllIds(supabase, 'jamb_questions'),
  ])
  const remoteTopics = new Set(remoteTopicIds)
  const remoteQuestions = new Set(remoteQuestionIds)
  const missingTopics = [...expectedTopicIds].filter((id) => !remoteTopics.has(id))
  const missingQuestions = [...expectedQuestionIds].filter((id) => !remoteQuestions.has(id))
  const extraTopics = [...remoteTopics].filter((id) => !expectedTopicIds.has(id))
  const extraQuestions = [...remoteQuestions].filter((id) => !expectedQuestionIds.has(id))
  const report = {
    ok: missingTopics.length === 0 && missingQuestions.length === 0,
    expectedTopics: expectedTopicIds.size,
    remoteTopics: remoteTopicIds.length,
    expectedQuestions: expectedQuestionIds.size,
    remoteQuestions: remoteQuestionIds.length,
    missingTopics: missingTopics.slice(0, 20),
    missingQuestions: missingQuestions.slice(0, 20),
    extraTopics: extraTopics.slice(0, 20),
    extraQuestions: extraQuestions.slice(0, 20),
  }
  console.log(JSON.stringify(report, null, 2))
  if (!report.ok) process.exit(1)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
