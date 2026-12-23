import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SquadSummary } from '../data/mock'

interface SquadState {
  joined: string[]
  hostOf: string[]
  created: SquadSummary[]
  join: (id: string) => void
  leave: (id: string) => void
  createSquad: (name: string) => SquadSummary
  removeSquad: (id: string) => void
  relinquishHost: (id: string) => void
}

export const useSquadStore = create<SquadState>()(
  persist(
    (set) => ({
      joined: ['ui-science'],
      hostOf: ['ui-science'],
      created: [],
      join: (id) =>
        set((state) => ({
          joined: state.joined.includes(id) ? state.joined : [...state.joined, id],
        })),
      leave: (id) =>
        set((state) => ({
          joined: state.joined.filter((item) => item !== id),
          hostOf: state.hostOf.filter((item) => item !== id),
        })),
      createSquad: (name) => {
        const id = `squad-${Date.now().toString(36)}`
        const clean = name.trim()
        const squad: SquadSummary = {
          id,
          name: clean,
          emoji: '🛡️',
          initial: clean.slice(0, 1).toUpperCase() || 'S',
          colorVar: 'var(--pk-sky-300)',
          members: 1,
          weeklyXp: 0,
          targetXp: 5000,
          rank: 99,
          privacy: 'Invite',
          joined: true,
          description: 'A fresh squad — invite friends to start.',
        }
        set((state) => ({
          created: [...state.created, squad],
          joined: [...state.joined, id],
          hostOf: [...state.hostOf, id],
        }))
        return squad
      },
      removeSquad: (id) =>
        set((state) => ({
          created: state.created.filter((squad) => squad.id !== id),
          joined: state.joined.filter((item) => item !== id),
          hostOf: state.hostOf.filter((item) => item !== id),
        })),
      relinquishHost: (id) =>
        set((state) => ({
          hostOf: state.hostOf.filter((item) => item !== id),
        })),
    }),
    { name: 'prepkit-squads' },
  ),
)
