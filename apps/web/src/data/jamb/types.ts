export type JambSubjectCode = 'ENG' | 'BIO' | 'CHE' | 'PHY' | 'MAT' | 'ECO' | 'GOV' | 'LIT' | 'AGR'

export type JambOptionKey = 'A' | 'B' | 'C' | 'D' | 'E'

export type JambTopicMatch = 'tag' | 'inferred'

export type JambTrend = 'rising' | 'stable' | 'declining' | 'retired' | 'new' | 'untested'

export interface JambQuestionOptions {
  A: string
  B: string
  C: string
  D: string
  E?: string
}

export interface JambQuestionSource {
  provider: 'stepwise' | 'eduprep' | 'africaexams'
  url: string
}

export interface JambPastQuestion {
  id: string
  subject: JambSubjectCode
  year: number
  stem: string
  options: JambQuestionOptions
  answer: JambOptionKey
  explanation?: string
  context?: string
  topics?: string[]
  topicId: string
  topicMatch: JambTopicMatch
  source: JambQuestionSource
}

export interface JambSyllabusSubtopic {
  id: string
  title: string
  details: string[]
  learningObjectives: string[]
}

export interface JambTopicAppearance {
  totalQuestions: number
  totalMarks: number
  yieldPct: number
  weightedQuestions: number
  weightedYieldPct: number
  yearsAppeared: number[]
  appearanceRatePct: number
  averageQuestionsPerYear: number
  firstYear?: number
  lastYear?: number
  trend: JambTrend
  rank: number
  repeated: boolean
  byYear: Record<number, number>
  weightedByYear: Record<number, number>
}

export interface JambSyllabusTopic {
  id: string
  code: string
  title: string
  subtopics: JambSyllabusSubtopic[]
  learningObjectives: string[]
  appearance: JambTopicAppearance
}

export interface JambTopicYearCell {
  topicId: string
  year: number
  questionCount: number
  weight: number
  weightedCount: number
  sharePct: number
  weightedSharePct: number
}

export interface JambYearSummary {
  year: number
  weight: number
  questionCount: number
  topicsTested: number
  weightedQuestionCount: number
}

export interface JambAppearanceMatrix {
  subject: JambSubjectCode
  yearFrom: number
  yearTo: number
  weighting: {
    method: 'exponential-decay'
    decay: number
    referenceYear: number
  }
  totalQuestions: number
  totalWeightedQuestions: number
  yearsWithQuestions: number[]
  yearWeights: Record<number, number>
  yearSummary: JambYearSummary[]
  cells: JambTopicYearCell[]
}

export interface JambSyllabus {
  subject: JambSubjectCode
  name: string
  edition: string
  source: {
    name: string
    url: string
    pdf: string
  }
  topics: JambSyllabusTopic[]
  appearanceMatrix: JambAppearanceMatrix
}

export interface JambCoverage {
  fromYear: number
  toYear: number
  yearsWithQuestions: number[]
  missingYears: number[]
}

export interface JambSubjectData {
  code: JambSubjectCode
  name: string
  slug: string
  syllabus: JambSyllabus
  questions: JambPastQuestion[]
  coverage: JambCoverage
}
