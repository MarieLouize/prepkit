import type { OptionKey } from '@prepkit/shared'
import type { DiagnosticQuestion } from '../data/biology-diagnostic'

export interface TopicScore {
  topic: string
  correct: number
  total: number
}

export interface ReviewItem {
  question: DiagnosticQuestion
  chosen?: OptionKey
  correct: boolean
}

export interface DiagnosticResult {
  correct: number
  total: number
  predicted: number
  low: number
  high: number
  percentile: number
  topPercent: number
  topics: TopicScore[]
  weakTopics: TopicScore[]
  review: ReviewItem[]
}

function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z))
  const d = 0.3989423 * Math.exp((-z * z) / 2)
  const p =
    d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return z > 0 ? 1 - p : p
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export function scoreDiagnostic(
  questions: DiagnosticQuestion[],
  answers: Record<string, OptionKey>,
): DiagnosticResult {
  const total = questions.length
  let correct = 0
  const topicMap = new Map<string, TopicScore>()
  const review: ReviewItem[] = []

  for (const question of questions) {
    const chosen = answers[question.id]
    const ok = chosen === question.answer
    if (ok) correct += 1

    const topic = topicMap.get(question.topic) ?? {
      topic: question.topic,
      correct: 0,
      total: 0,
    }
    topic.total += 1
    if (ok) topic.correct += 1
    topicMap.set(question.topic, topic)

    review.push({ question, chosen, correct: ok })
  }

  const predicted = total > 0 ? Math.round((correct / total) * 100) : 0
  const cdf = normalCdf((predicted - 50) / 18)
  const percentile = Math.round(cdf * 100)
  const topPercent = clamp(Math.round((1 - cdf) * 100), 1, 99)
  const topics = [...topicMap.values()]
  const weakTopics = topics
    .filter((topic) => topic.correct < topic.total)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)
    .slice(0, 3)

  return {
    correct,
    total,
    predicted,
    low: clamp(predicted - 6, 0, 100),
    high: clamp(predicted + 6, 0, 100),
    percentile,
    topPercent,
    topics,
    weakTopics,
    review,
  }
}
