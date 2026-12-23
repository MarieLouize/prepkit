import type { Question } from '@prepkit/shared'

export interface RawQuestionBlock {
  subject: string
  year: number
  text: string
}

export function parseQuestions(blocks: RawQuestionBlock[]): Question[] {
  if (blocks.length > 0) {
    throw new Error('parseQuestions: extraction/OCR not implemented yet')
  }
  return []
}
