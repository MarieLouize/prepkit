import type { OptionKey } from '@prepkit/shared'
import type { SessionResult } from './api'
import type { DiagnosticResult } from './score'

export function diagnosticResultFromSession(result: SessionResult): DiagnosticResult {
  return {
    correct: result.correct,
    total: result.total,
    predicted: result.predicted,
    low: result.predictedLow,
    high: result.predictedHigh,
    percentile: result.percentile,
    topPercent: result.topPercent,
    topics: result.topics.map((topic) => ({
      topic: topic.topicId,
      correct: topic.correct,
      total: topic.total,
    })),
    weakTopics: result.weakTopics.map((topic) => ({
      topic: topic.topicId,
      correct: topic.correct,
      total: topic.total,
    })),
    review: result.review.map((item) => ({
      question: {
        id: item.questionId,
        topic: item.topicId,
        stem: item.stem,
        options: item.options as Record<OptionKey, string>,
        answer: item.answer as OptionKey,
        explanation: item.explanation ?? '',
      },
      chosen: (item.chosen ?? undefined) as OptionKey | undefined,
      correct: item.correct,
    })),
  }
}
