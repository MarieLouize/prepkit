import type { PackMeta, PackTier, Question, SubjectCode } from '@prepkit/shared'

export interface BuildPackInput {
  subject: SubjectCode
  edition: string
  tier: PackTier
  questions: Question[]
}

export function buildPack(input: BuildPackInput): PackMeta {
  const topics = [...new Set(input.questions.map((question) => question.topicId))]
  const questionIds = input.questions.map((question) => question.id)
  const json = JSON.stringify({ questions: input.questions })

  return {
    subject: input.subject,
    edition: input.edition,
    tier: input.tier,
    bytes: Buffer.byteLength(json, 'utf8'),
    topics,
    questionIds,
    checksum: 'pending',
  }
}
