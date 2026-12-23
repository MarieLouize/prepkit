import type { MarksMapCell, Question, Trend } from '@prepkit/shared'

export function buildMarksMap(questions: Question[], years: number[]): MarksMapCell[] {
  const weights = new Map<number, number>()
  const count = years.length
  years.forEach((year, index) => {
    weights.set(year, count > 0 ? (index + 1) / count : 0)
  })

  const cells = new Map<string, MarksMapCell>()
  for (const question of questions) {
    if (!years.includes(question.year)) continue
    const key = `${question.topicId}:${question.year}`
    const cell =
      cells.get(key) ??
      ({
        topicId: question.topicId,
        year: question.year,
        questionCount: 0,
        marks: 0,
        yieldPct: 0,
        recencyWeighted: 0,
        trend: 'stable' as Trend,
      } satisfies MarksMapCell)
    cell.questionCount += 1
    cell.marks += 1
    cells.set(key, cell)
  }

  const perYearTotal = new Map<number, number>()
  for (const cell of cells.values()) {
    perYearTotal.set(cell.year, (perYearTotal.get(cell.year) ?? 0) + cell.questionCount)
  }

  for (const cell of cells.values()) {
    const total = perYearTotal.get(cell.year) ?? 0
    cell.yieldPct = total > 0 ? cell.questionCount / total : 0
    cell.recencyWeighted = cell.questionCount * (weights.get(cell.year) ?? 0)
  }

  return [...cells.values()]
}
