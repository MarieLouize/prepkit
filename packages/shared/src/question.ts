export type SubjectCode = 'BIO' | 'ENG' | 'CHE' | 'PHY' | 'MAT' | 'ECO' | 'GOV' | 'LIT' | 'AGR'

export type OptionKey = 'A' | 'B' | 'C' | 'D'

export type QuestionStatus = 'draft' | 'verified' | 'published'

export interface Question {
  id: string
  subject: SubjectCode
  year: number
  stem: string
  options: Record<OptionKey, string>
  answer: OptionKey
  answerConfidence: number
  topicId: string
  subtopicId?: string
  difficulty: number
  explanationId?: string
  source?: { doc: string; page?: number }
  status: QuestionStatus
}
