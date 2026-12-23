import type { JambCoverage, JambPastQuestion, JambSubjectCode, JambSubjectData } from './types'
import { jambSyllabus } from './syllabus'
import { englishQuestions } from './questions/english'
import { biologyQuestions } from './questions/biology'
import { chemistryQuestions } from './questions/chemistry'
import { physicsQuestions } from './questions/physics'
import { mathematicsQuestions } from './questions/mathematics'
import { economicsQuestions } from './questions/economics'
import { governmentQuestions } from './questions/government'
import { literatureQuestions } from './questions/literature'
import { agriculturalScienceQuestions } from './questions/agricultural_science'

export * from './types'
export { jambSyllabus }
export { englishQuestions } from './questions/english'
export { biologyQuestions } from './questions/biology'
export { chemistryQuestions } from './questions/chemistry'
export { physicsQuestions } from './questions/physics'
export { mathematicsQuestions } from './questions/mathematics'
export { economicsQuestions } from './questions/economics'
export { governmentQuestions } from './questions/government'
export { literatureQuestions } from './questions/literature'
export { agriculturalScienceQuestions } from './questions/agricultural_science'

export const JAMB_YEAR_FROM = 2006
export const JAMB_YEAR_TO = 2025

const subjectMeta: Array<{ code: JambSubjectCode; name: string; slug: string; questions: JambPastQuestion[] }> = [
  { code: 'ENG', name: 'English Language', slug: 'english', questions: englishQuestions },
  { code: 'BIO', name: 'Biology', slug: 'biology', questions: biologyQuestions },
  { code: 'CHE', name: 'Chemistry', slug: 'chemistry', questions: chemistryQuestions },
  { code: 'PHY', name: 'Physics', slug: 'physics', questions: physicsQuestions },
  { code: 'MAT', name: 'Mathematics', slug: 'mathematics', questions: mathematicsQuestions },
  { code: 'ECO', name: 'Economics', slug: 'economics', questions: economicsQuestions },
  { code: 'GOV', name: 'Government', slug: 'government', questions: governmentQuestions },
  { code: 'LIT', name: 'Literature in English', slug: 'literature', questions: literatureQuestions },
  { code: 'AGR', name: 'Agricultural Science', slug: 'agricultural-science', questions: agriculturalScienceQuestions },
]

function buildCoverage(questions: JambPastQuestion[]): JambCoverage {
  const years = [...new Set(questions.map((question) => question.year))].sort((a, b) => a - b)
  const yearSet = new Set(years)
  const missingYears: number[] = []
  for (let year = JAMB_YEAR_FROM; year <= JAMB_YEAR_TO; year += 1) {
    if (!yearSet.has(year)) missingYears.push(year)
  }
  return { fromYear: JAMB_YEAR_FROM, toYear: JAMB_YEAR_TO, yearsWithQuestions: years, missingYears }
}

export const jambSubjects: JambSubjectData[] = subjectMeta.map((item) => ({
  ...item,
  syllabus: jambSyllabus[item.code],
  coverage: buildCoverage(item.questions),
}))

export const jambQuestionsBySubject: Record<JambSubjectCode, JambPastQuestion[]> = {
  ENG: englishQuestions,
  BIO: biologyQuestions,
  CHE: chemistryQuestions,
  PHY: physicsQuestions,
  MAT: mathematicsQuestions,
  ECO: economicsQuestions,
  GOV: governmentQuestions,
  LIT: literatureQuestions,
  AGR: agriculturalScienceQuestions,
}

export function jambSubjectByCode(code: JambSubjectCode): JambSubjectData | undefined {
  return jambSubjects.find((subject) => subject.code === code)
}

export const jambQuestions: JambPastQuestion[] = jambSubjects.flatMap((subject) => subject.questions)

export function jambQuestionsFor(code: JambSubjectCode, year?: number): JambPastQuestion[] {
  const questions = jambQuestionsBySubject[code]
  return year === undefined ? questions : questions.filter((question) => question.year === year)
}
