import { mockExamQuestions } from './mock'
import type { DiagnosticQuestion } from './biology-diagnostic'

export interface PastPaper {
  year: number
  title: string
  minutes: number
}

export const pastPapers: PastPaper[] = [
  { year: 2024, title: 'JAMB Biology 2024', minutes: 10 },
  { year: 2023, title: 'JAMB Biology 2023', minutes: 10 },
  { year: 2022, title: 'JAMB Biology 2022', minutes: 10 },
  { year: 2021, title: 'JAMB Biology 2021', minutes: 10 },
  { year: 2020, title: 'JAMB Biology 2020', minutes: 10 },
]

export const PAPER_QUESTION_COUNT = 10

export function paperByYear(year: number): PastPaper | undefined {
  return pastPapers.find((paper) => paper.year === year)
}

export function paperQuestions(year: number): DiagnosticQuestion[] {
  const len = mockExamQuestions.length
  if (len === 0) return []
  const offset = (year * 5) % len
  return Array.from({ length: Math.min(PAPER_QUESTION_COUNT, len) }, (_, i) => {
    return mockExamQuestions[(offset + i) % len]!
  })
}
