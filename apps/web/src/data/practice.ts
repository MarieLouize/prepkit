export interface MockHistoryItem {
  id: string
  date: string
  subject: string
  predicted: number
  correct: number
  total: number
}

export const mockHistory: MockHistoryItem[] = [
  { id: 'mock-1', date: '2 days ago', subject: 'BIO', predicted: 62, correct: 8, total: 12 },
  { id: 'mock-2', date: '5 days ago', subject: 'BIO', predicted: 55, correct: 7, total: 12 },
  { id: 'mock-3', date: '1 week ago', subject: 'BIO', predicted: 48, correct: 6, total: 12 },
  { id: 'mock-4', date: '2 weeks ago', subject: 'BIO', predicted: 41, correct: 5, total: 12 },
]

export function newSessionId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

const ACTIVE_DIAGNOSTIC_KEY = 'prepkit-active-diagnostic'

export function startDiagnosticSession(): string {
  const id = newSessionId()
  try {
    localStorage.setItem(ACTIVE_DIAGNOSTIC_KEY, id)
  } catch {}
  return id
}

export function activeDiagnosticSession(): string | null {
  try {
    return localStorage.getItem(ACTIVE_DIAGNOSTIC_KEY)
  } catch {
    return null
  }
}

export function clearDiagnosticSession(): void {
  try {
    localStorage.removeItem(ACTIVE_DIAGNOSTIC_KEY)
  } catch {}
}
