import { create } from 'zustand'
import type { OptionKey } from '@prepkit/shared'
import type { DiagnosticResult } from '../lib/score'

export interface ExamState {
  result: DiagnosticResult
  answers: Record<string, OptionKey>
}

export interface EarnEvent {
  id: number
  kind: 'xp' | 'gems'
  amount: number
}

interface AppState {
  coins: number
  gems: number
  streak: number
  diagAnswers: Record<string, OptionKey>
  exam: ExamState | null
  selectedTopic: string
  activeLessonId: string
  earnEvents: EarnEvent[]
  addCoins: (amount: number) => void
  addXp: (amount: number) => void
  syncStats: (stats: { xp: number; gems: number; streak: number }) => void
  dismissEarnEvent: (id: number) => void
  setDiagAnswers: (answers: Record<string, OptionKey>) => void
  setExam: (exam: ExamState) => void
  setSelectedTopic: (topic: string) => void
  setActiveLessonId: (id: string) => void
  resetDiagnostic: () => void
}

let nextEarnEventId = 1

function withEarnEvent(state: AppState, kind: EarnEvent['kind'], amount: number): Partial<AppState> {
  if (amount <= 0) return {}
  return {
    earnEvents: [...state.earnEvents, { id: nextEarnEventId++, kind, amount }],
  }
}

export const useAppStore = create<AppState>((set) => ({
  coins: 1340,
  gems: 52,
  streak: 12,
  diagAnswers: {},
  exam: null,
  selectedTopic: 'Cell biology',
  activeLessonId: 'cell-biology',
  earnEvents: [],
  addCoins: (amount) =>
    set((state) => ({
      coins: state.coins + amount,
      ...withEarnEvent(state, 'gems', amount),
    })),
  addXp: (amount) =>
    set((state) => ({
      gems: state.gems + amount,
      ...withEarnEvent(state, 'xp', amount),
    })),
  syncStats: ({ xp, gems, streak }) => set({ gems: xp, coins: gems, streak }),
  dismissEarnEvent: (id) =>
    set((state) => ({
      earnEvents: state.earnEvents.filter((event) => event.id !== id),
    })),
  setDiagAnswers: (answers) => set({ diagAnswers: answers }),
  setExam: (exam) => set({ exam }),
  setSelectedTopic: (topic) => set({ selectedTopic: topic }),
  setActiveLessonId: (id) => set({ activeLessonId: id }),
  resetDiagnostic: () => set({ diagAnswers: {} }),
}))
