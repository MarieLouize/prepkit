import type { Question } from '@prepkit/shared'

export interface SyllabusTopic {
  topicId: string
  name: string
  prerequisites?: string[]
}

export function tagQuestions(questions: Question[], syllabus: SyllabusTopic[]): Question[] {
  const known = new Set(syllabus.map((topic) => topic.topicId))
  return questions.map((question) => ({
    ...question,
    topicId: known.has(question.topicId) ? question.topicId : 'UNMAPPED',
  }))
}
