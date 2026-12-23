import type { OptionKey, SubjectCode } from './question'

export type AttemptMode =
  | 'diagnostic'
  | 'drill'
  | 'mock'
  | 'srs'
  | 'daily'
  | 'checkpoint'
  | 'review'

export interface Profile {
  id: string
  name: string
  examYear: number
  subjects: SubjectCode[]
  targetScore?: number
  streak: number
  readiness?: number
  createdAt: number
}

export interface Attempt {
  id?: number
  questionId: string
  chosen: OptionKey
  correct: boolean
  ms: number
  mode: AttemptMode
  at: number
  synced: 0 | 1
}

export interface TopicMastery {
  topicId: string
  state: 'not_started' | 'learning' | 'practicing' | 'mastered'
  accuracy: number
  lastSeen: number
}

export interface SrsCard {
  questionId: string
  ease: number
  interval: number
  dueAt: number
}

export interface MockResult {
  id: string
  score: number
  predicted: number
  percentile?: number
  breakdown: Record<string, number>
  at: number
}

export type OutboxKind = 'attempt' | 'mock' | 'profile' | 'share'

export interface OutboxItem {
  id?: number
  kind: OutboxKind
  payload: unknown
  createdAt: number
  synced?: 0 | 1
}
