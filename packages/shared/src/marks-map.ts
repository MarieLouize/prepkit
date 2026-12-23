export type Trend = 'rising' | 'stable' | 'declining' | 'retired'

export type MasteryState = 'not_started' | 'learning' | 'practicing' | 'mastered'

export interface MarksMapCell {
  topicId: string
  year: number
  questionCount: number
  marks: number
  yieldPct: number
  recencyWeighted: number
  trend: Trend
}

export interface MarksMapTopic {
  topicId: string
  name: string
  subject: string
  yieldPct: number
  recencyWeighted: number
  trend: Trend
  questionCount: number
}
