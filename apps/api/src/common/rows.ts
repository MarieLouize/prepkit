export interface ProfileRow {
  id: string
  email: string | null
  name: string
  exam_year: number
  state: string
  target_course: string
  target_score: number
  daily_goal: string
  daily_goal_questions: number
  subjects: string[]
  setup_complete: boolean
  xp: number
  gems: number
  streak: number
  longest_streak: number
  freezes: number
  last_active_date: string | null
  readiness: number
  subscription_tier: string
  subscription_expires_at: string | null
  cancel_at_period_end: boolean
  premium_mock_credits: number
  role: string
  school: string
  is_admin: boolean
  timezone: string
  preferences: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface TopicRow {
  id: string
  subject: string
  code: string
  title: string
  subtopics: unknown
  learning_objectives: unknown
  appearance: unknown
  yield_pct: number
  weighted_yield_pct: number
  total_questions: number
}

export interface QuestionRow {
  id: string
  subject: string
  year: number
  topic_id: string
  stem: string
  options: Record<string, string>
  answer: string
  explanation: string | null
  context: string | null
  topics: string[]
  source: Record<string, unknown>
}

export interface AttemptRow {
  id: number
  user_id: string
  client_id: string
  session_ref: string | null
  question_id: string
  subject: string
  topic_id: string
  chosen: string | null
  correct: boolean
  ms: number
  mode: string
  error_type: string | null
  answered_at: string
}

export interface MasteryRow {
  user_id: string
  topic_id: string
  subject: string
  attempts: number
  correct: number
  accuracy: number
  state: string
  last_seen: string | null
}

export interface SessionRow {
  id: string
  user_id: string
  kind: 'diagnostic' | 'mock'
  subject_codes: string[]
  question_ids: string[]
  status: 'active' | 'submitted' | 'abandoned'
  is_preview: boolean
  duration_minutes: number | null
  started_at: string
  submitted_at: string | null
  score: number | null
  predicted: number | null
  percentile: number | null
  breakdown: unknown
  result: unknown
}

export interface DailyActivityRow {
  user_id: string
  activity_date: string
  question_count: number
  xp_gained: number
  goal_bonus_awarded: boolean
}

export interface DailyChallengeRow {
  user_id: string
  challenge_date: string
  question_ids: string[]
  completed_at: string | null
  score: number | null
}

export interface SrsCardRow {
  user_id: string
  question_id: string
  subject: string
  topic_id: string
  ease: number
  interval_days: number
  reps: number
  lapses: number
  due_at: string
  last_reviewed_at: string | null
}

export interface ReviewItemRow {
  user_id: string
  question_id: string
  subject: string
  topic_id: string
  wrong_count: number
  consecutive_correct: number
  last_wrong_at: string
  resolved_at: string | null
}
