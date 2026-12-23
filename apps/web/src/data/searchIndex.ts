import { ROUTES } from '../routes'

export type SearchCategory = 'Learn' | 'Practice' | 'Screens'

export interface SearchEntry {
  id: string
  label: string
  description: string
  category: SearchCategory
  path: string
}

export const searchIndex: SearchEntry[] = [
  {
    id: 'diagnostic',
    label: 'Biology diagnostic',
    description: '24 questions · score and weak topics',
    category: 'Practice',
    path: ROUTES.diagnostic,
  },
  {
    id: 'mock',
    label: 'Mock exam',
    description: 'Timed CBT simulator',
    category: 'Practice',
    path: ROUTES.simulator,
  },
  {
    id: 'review',
    label: 'Review queue',
    description: 'Spaced repetition cards',
    category: 'Practice',
    path: ROUTES.reviewQueue,
  },
  {
    id: 'marks',
    label: 'Repeated Topics',
    description: 'Where Biology marks concentrate',
    category: 'Learn',
    path: ROUTES.marksMap,
  },
  {
    id: 'learn',
    label: 'Learn path',
    description: 'Today’s path for a topic',
    category: 'Learn',
    path: ROUTES.learnPath,
  },
  {
    id: 'lesson-cell',
    label: 'The cell: life’s basic unit',
    description: 'Cell biology lesson',
    category: 'Learn',
    path: '/lesson/cell-biology',
  },
  {
    id: 'lesson-gen',
    label: 'Genes, alleles and simple crosses',
    description: 'Genetics lesson',
    category: 'Learn',
    path: '/lesson/genetics',
  },
  {
    id: 'squad',
    label: 'Squads',
    description: 'Your study groups',
    category: 'Screens',
    path: ROUTES.squad,
  },
  {
    id: 'achievements',
    label: 'Achievements',
    description: 'Badges and rewards',
    category: 'Screens',
    path: ROUTES.achievements,
  },
  {
    id: 'referrals',
    label: 'Invite & earn',
    description: 'Referral link and rewards',
    category: 'Screens',
    path: ROUTES.referrals,
  },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    description: 'Tops this week',
    category: 'Screens',
    path: ROUTES.leaderboard,
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Account, study and privacy',
    category: 'Screens',
    path: ROUTES.settings,
  },
  {
    id: 'profile',
    label: 'Profile',
    description: 'Your public profile',
    category: 'Screens',
    path: ROUTES.profile,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    description: 'Updates and reminders',
    category: 'Screens',
    path: ROUTES.notifications,
  },
]
