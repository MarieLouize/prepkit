export interface HighScoreRow {
  name: string
  score: number
  detail: string
  you?: boolean
}

export const mockHighscores: HighScoreRow[] = [
  { name: 'Ada Okoye', score: 92, detail: 'Biology mock' },
  { name: 'You', score: 78, detail: 'Biology mock', you: true },
  { name: 'Chidi Eze', score: 71, detail: 'Biology mock' },
  { name: 'Halima Musa', score: 66, detail: 'Biology mock' },
  { name: 'Zuri Ade', score: 60, detail: 'Biology mock' },
]

export const quizHighscores: HighScoreRow[] = [
  { name: 'Yusuf Bello', score: 88, detail: 'Genetics quiz' },
  { name: 'You', score: 75, detail: 'Genetics quiz', you: true },
  { name: 'Ngozi Umeh', score: 70, detail: 'Cell biology quiz' },
  { name: 'Sani Ibrahim', score: 62, detail: 'Ecology quiz' },
  { name: 'Boma Peters', score: 58, detail: 'Nutrition quiz' },
]
