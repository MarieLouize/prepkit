import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PlanId = 'free' | 'monthly' | 'exam'
export type FontScale = 'Small' | 'Default' | 'Large'
export type ThemePreference = 'light' | 'dark'

interface SettingsState {
  studyReminders: boolean
  competitionUpdates: boolean
  socialUpdates: boolean
  quietHours: string
  profileVisibility: 'Public' | 'Friends' | 'Private'
  showOnLeaderboard: boolean
  challengeInvites: boolean
  analytics: boolean
  dataSaver: boolean
  reducedMotion: boolean
  fontScale: FontScale
  theme: ThemePreference
  offlinePacks: Record<string, boolean>
  plan: PlanId
  update: (
    patch: Partial<
      Omit<SettingsState, 'update' | 'setOfflinePack' | 'setPlan'>
    >,
  ) => void
  setOfflinePack: (id: string, installed: boolean) => void
  setPlan: (plan: PlanId) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      studyReminders: true,
      competitionUpdates: true,
      socialUpdates: false,
      quietHours: '22:00',
      profileVisibility: 'Public',
      showOnLeaderboard: true,
      challengeInvites: true,
      analytics: true,
      dataSaver: false,
      reducedMotion: false,
      fontScale: 'Default',
      theme: 'light',
      offlinePacks: { 'bio-2027': true },
      plan: 'free',
      update: (patch) => set(patch),
      setOfflinePack: (id, installed) =>
        set((state) => ({ offlinePacks: { ...state.offlinePacks, [id]: installed } })),
      setPlan: (plan) => set({ plan }),
    }),
    {
      name: 'prepkit-settings',
      version: 1,
      migrate: (persisted) => {
        const state = persisted as Partial<SettingsState> | undefined
        if (state && state.theme !== 'light' && state.theme !== 'dark') {
          return { ...state, theme: 'light' } as SettingsState
        }
        return (state ?? {}) as SettingsState
      },
    },
  ),
)
