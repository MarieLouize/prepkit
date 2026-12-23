import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ProfileSummary } from '../lib/api'

export interface Profile {
  name: string
  examYear: string
  state: string
  subjects: string[]
  targetCourse: string
  targetScore: string
  dailyGoal: string
  reminderTime: string
}

const defaultProfile: Profile = {
  name: '',
  examYear: '2027',
  state: '',
  subjects: ['ENG', 'BIO', 'CHE', 'PHY'],
  targetCourse: '',
  targetScore: '280',
  dailyGoal: '20 questions',
  reminderTime: '19:00',
}

function profileFromSummary(summary: ProfileSummary): Profile {
  return {
    name: summary.name || '',
    examYear: String(summary.examYear || 2027),
    state: summary.state || '',
    subjects: summary.subjects?.length ? summary.subjects : defaultProfile.subjects,
    targetCourse: summary.targetCourse || '',
    targetScore: String(summary.targetScore || 280),
    dailyGoal: summary.dailyGoal || `${summary.dailyGoalQuestions || 20} questions`,
    reminderTime: defaultProfile.reminderTime,
  }
}

function fallbackName(metadata: Record<string, unknown> | undefined, email: string | null): string {
  const meta = metadata ?? {}
  if (typeof meta.full_name === 'string' && meta.full_name.trim()) return meta.full_name.trim()
  if (typeof meta.name === 'string' && meta.name.trim()) return meta.name.trim()
  return email ? (email.split('@')[0] ?? '') : ''
}

type Status = 'guest' | 'pending' | 'authenticated'

interface AuthState {
  status: Status
  identifier: string
  userEmail: string | null
  setupComplete: boolean
  isDemo: boolean
  profile: Profile
  setPending: (identifier: string) => void
  setRemoteProfile: (summary: ProfileSummary) => void
  setSessionFallback: (email: string | null, metadata?: Record<string, unknown>) => void
  loginDemo: () => void
  logout: () => void
  updateProfile: (patch: Partial<Profile>) => void
  completeSetup: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      status: 'guest',
      identifier: '',
      userEmail: null,
      setupComplete: false,
      isDemo: false,
      profile: defaultProfile,
      setPending: (identifier) =>
        set({ status: 'pending', identifier, setupComplete: false, isDemo: false }),
      setRemoteProfile: (summary) =>
        set({
          status: 'authenticated',
          identifier: summary.email ?? '',
          userEmail: summary.email,
          setupComplete: Boolean(summary.setupComplete),
          isDemo: false,
          profile: profileFromSummary(summary),
        }),
      setSessionFallback: (email, metadata) =>
        set((state) => {
          const sameUser = state.userEmail === email
          return {
            status: 'authenticated',
            identifier: email ?? '',
            userEmail: email,
            setupComplete: sameUser ? state.setupComplete : false,
            isDemo: false,
            profile: sameUser
              ? state.profile
              : { ...defaultProfile, name: fallbackName(metadata, email) },
          }
        }),
      loginDemo: () =>
        set({
          status: 'authenticated',
          identifier: 'demo@prepkit.app',
          userEmail: 'demo@prepkit.app',
          setupComplete: true,
          isDemo: true,
          profile: { ...defaultProfile, name: 'Demo Scholar' },
        }),
      logout: () =>
        set({
          status: 'guest',
          identifier: '',
          userEmail: null,
          setupComplete: false,
          isDemo: false,
          profile: defaultProfile,
        }),
      updateProfile: (patch) =>
        set((state) => ({ profile: { ...state.profile, ...patch } })),
      completeSetup: () => set({ setupComplete: true }),
    }),
    { name: 'prepkit-auth' },
  ),
)
