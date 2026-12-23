import type { OptionKey } from '@prepkit/shared'
import { biologyDiagnostic, type DiagnosticQuestion } from './biology-diagnostic'
import { slugify } from '../lib/slug'

export interface SubjectCardData {
  code: string
  name: string
  initial: string
  colorVar: string
  progress: number
  locked: boolean
}

export const subjects: SubjectCardData[] = [
  { code: 'BIO', name: 'Biology', initial: 'B', colorVar: 'var(--pk-sub-bio)', progress: 34, locked: false },
  { code: 'ENG', name: 'English', initial: 'E', colorVar: 'var(--pk-sub-english)', progress: 0, locked: true },
  { code: 'CHE', name: 'Chemistry', initial: 'C', colorVar: 'var(--pk-sub-chem)', progress: 0, locked: true },
  { code: 'PHY', name: 'Physics', initial: 'P', colorVar: 'var(--pk-sub-physics)', progress: 0, locked: true },
]

export type Trend = 'rising' | 'stable' | 'declining'

export interface MarksTopic {
  topic: string
  yieldPct: number
  questions: number
  trend: Trend
  mastery: number
}

export const biologyMarksMap: MarksTopic[] = [
  { topic: 'Cell biology', yieldPct: 14, questions: 42, trend: 'rising', mastery: 70 },
  { topic: 'Genetics', yieldPct: 13, questions: 39, trend: 'stable', mastery: 45 },
  { topic: 'Human physiology', yieldPct: 12, questions: 36, trend: 'rising', mastery: 35 },
  { topic: 'Ecology', yieldPct: 10, questions: 30, trend: 'stable', mastery: 60 },
  { topic: 'Plant physiology', yieldPct: 9, questions: 27, trend: 'stable', mastery: 55 },
  { topic: 'Cell division', yieldPct: 8, questions: 24, trend: 'declining', mastery: 80 },
  { topic: 'Nutrition', yieldPct: 8, questions: 24, trend: 'stable', mastery: 20 },
  { topic: 'Excretion', yieldPct: 7, questions: 21, trend: 'rising', mastery: 30 },
  { topic: 'Reproduction', yieldPct: 6, questions: 18, trend: 'stable', mastery: 0 },
  { topic: 'Transport', yieldPct: 6, questions: 18, trend: 'stable', mastery: 40 },
  { topic: 'Evolution', yieldPct: 7, questions: 21, trend: 'declining', mastery: 0 },
]

const extraQuestions: DiagnosticQuestion[] = [
  {
    id: 'bio-nut-1',
    topic: 'Nutrition',
    stem: 'Which vitamin is needed for normal blood clotting?',
    options: { A: 'Vitamin A', B: 'Vitamin C', C: 'Vitamin K', D: 'Vitamin D' },
    answer: 'C',
    explanation:
      'Vitamin K is needed for the synthesis of clotting factors in the liver. Vitamin A supports vision, C supports collagen and immunity, and D supports calcium absorption.',
  },
  {
    id: 'bio-tra-1',
    topic: 'Transport',
    stem: 'Water and mineral salts move from the roots to the leaves mainly through the:',
    options: { A: 'phloem', B: 'xylem', C: 'cambium', D: 'cortex' },
    answer: 'B',
    explanation:
      'Xylem vessels carry water and dissolved minerals upwards. Phloem translocates sugars made in the leaves.',
  },
  {
    id: 'bio-rep-1',
    topic: 'Reproduction',
    stem: 'In humans, fertilisation normally occurs in the:',
    options: { A: 'ovary', B: 'fallopian tube', C: 'uterus', D: 'cervix' },
    answer: 'B',
    explanation:
      'The sperm meets the egg in the fallopian tube (oviduct). The zygote then travels to the uterus to implant.',
  },
  {
    id: 'bio-coo-1',
    topic: 'Coordination',
    stem: 'Which part of the nervous system controls involuntary actions such as heartbeat?',
    options: {
      A: 'somatic nervous system',
      B: 'autonomic nervous system',
      C: 'cerebrum',
      D: 'cerebellum',
    },
    answer: 'B',
    explanation:
      'The autonomic nervous system controls involuntary functions. The somatic system controls voluntary movement.',
  },
  {
    id: 'bio-evo-1',
    topic: 'Evolution',
    stem: 'The theory of evolution by natural selection was proposed by:',
    options: { A: 'Gregor Mendel', B: 'Charles Darwin', C: 'Louis Pasteur', D: 'Robert Hooke' },
    answer: 'B',
    explanation:
      'Charles Darwin proposed natural selection. Mendel founded genetics, Pasteur disproved spontaneous generation, and Hooke described cells.',
  },
]

export const mockExamQuestions: DiagnosticQuestion[] = [...biologyDiagnostic, ...extraQuestions]

export function drillQuestions(topic: string): DiagnosticQuestion[] {
  const own = mockExamQuestions.filter((question) => question.topic === topic)
  const rest = mockExamQuestions.filter((question) => question.topic !== topic)
  return [...own, ...rest].slice(0, 5)
}

export function quizQuestions(topic: string): DiagnosticQuestion[] {
  const own = mockExamQuestions.filter((question) => question.topic === topic)
  const rest = mockExamQuestions.filter((question) => question.topic !== topic)
  return [...own, ...rest].slice(0, 8)
}

export interface LessonSection {
  heading: string
  body: string
}

export interface LessonContent {
  id: string
  topic: string
  title: string
  minutes: number
  sections: LessonSection[]
  checkpoints: DiagnosticQuestion[]
}

export const lessons: Record<string, LessonContent> = {
  'cell-biology': {
    id: 'cell-biology',
    topic: 'Cell biology',
    title: 'The cell: life’s basic unit',
    minutes: 6,
    sections: [
      {
        heading: 'The big idea',
        body: 'Every living thing is made of cells. A cell is the smallest unit that can carry out all the processes of life: taking in nutrients, releasing energy, building proteins and responding to its environment.',
      },
      {
        heading: 'What JAMB tests',
        body: 'Expect questions that match organelles to functions. The mitochondrion releases energy through respiration, the ribosome builds proteins, the nucleus stores DNA, and the Golgi apparatus packages and modifies proteins.',
      },
      {
        heading: 'Common trap',
        body: 'Do not confuse the mitochondrion (energy) with the ribosome (protein synthesis). Diagrams often ask you to label both, so learn their positions as well as their jobs.',
      },
    ],
    checkpoints: biologyDiagnostic.filter(
      (question) => question.topic === 'Cell biology' || question.topic === 'Cell division',
    ),
  },
  genetics: {
    id: 'genetics',
    topic: 'Genetics',
    title: 'Genes, alleles and simple crosses',
    minutes: 7,
    sections: [
      {
        heading: 'The big idea',
        body: 'A gene is a section of DNA that codes for a trait. Different versions of the same gene are called alleles. In a heterozygote the dominant allele is expressed, while the recessive allele is hidden.',
      },
      {
        heading: 'Monohybrid crosses',
        body: 'A cross between two heterozygotes (Tt × Tt) gives TT, Tt, Tt and tt. Three offspring show the dominant trait and one shows the recessive trait, a 3 : 1 ratio.',
      },
      {
        heading: 'Common trap',
        body: 'A gene and an allele are not the same thing. A gene is the unit of heredity; an allele is one version of that gene. Read the wording of the question carefully.',
      },
    ],
    checkpoints: biologyDiagnostic.filter((question) => question.topic === 'Genetics'),
  },
}

function genericLesson(topic: string, id: string): LessonContent {
  const checkpoints = mockExamQuestions
    .filter((question) => question.topic === topic)
    .slice(0, 3)

  return {
    id,
    topic,
    title: `${topic}: the high-yield basics`,
    minutes: 5,
    sections: [
      {
        heading: 'The big idea',
        body: `This lesson covers the parts of ${topic.toLowerCase()} that JAMB asks about most often. Focus on definitions, processes and how they connect.`,
      },
      {
        heading: 'What JAMB tests',
        body: `Expect direct recall and application questions. Practise describing ${topic.toLowerCase()} in your own words, then match each idea to a real example.`,
      },
      {
        heading: 'Common trap',
        body: 'Read the question carefully. JAMB often swaps similar terms, so underline the exact process or structure being asked about.',
      },
    ],
    checkpoints,
  }
}

export function lessonIdForTopic(topic: string): string {
  const existing = Object.values(lessons).find((lesson) => lesson.topic === topic)
  return existing?.id ?? `topic-${slugify(topic)}`
}

export const allLessons: Record<string, LessonContent> = { ...lessons }

for (const topic of biologyMarksMap) {
  const id = lessonIdForTopic(topic.topic)
  if (!allLessons[id]) allLessons[id] = genericLesson(topic.topic, id)
}

export function lessonForTopic(topic: string): LessonContent {
  return allLessons[lessonIdForTopic(topic)] ?? lessons['cell-biology']!
}

export function topicFromSlug(slug: string): string {
  return biologyMarksMap.find((topic) => slugify(topic.topic) === slug)?.topic ?? 'Cell biology'
}

export interface ReviewCard {
  id: string
  topic: string
  due: string
  question: DiagnosticQuestion
}

export const reviewQueue: ReviewCard[] = mockExamQuestions.slice(0, 4).map((question, index) => ({
  id: question.id,
  topic: question.topic,
  due: index < 2 ? 'Due today' : 'Due tomorrow',
  question,
}))

export interface SquadMember {
  name: string
  initials: string
  weeklyXp: number
  you?: boolean
}

export const squad = {
  name: 'UI Science Squad',
  rank: 4,
  weeklyXp: 4210,
  members: [
    { name: 'Ada Okoye', initials: 'A', weeklyXp: 1280 },
    { name: 'You', initials: 'Y', weeklyXp: 1105, you: true },
    { name: 'Boma Peters', initials: 'B', weeklyXp: 980 },
    { name: 'Zuri Ade', initials: 'Z', weeklyXp: 845 },
  ] satisfies SquadMember[],
}

export interface SquadDuel {
  rivalId: string
  rivalName: string
  rivalEmoji: string
  rivalColorVar: string
  rivalWeeklyXp: number
}

export const squadDuels: Record<string, SquadDuel> = {
  'ui-science': {
    rivalId: 'night-owls',
    rivalName: 'Night Owls',
    rivalEmoji: '🌙',
    rivalColorVar: 'var(--pk-sub-physics)',
    rivalWeeklyXp: 6120,
  },
  'jamb-2027': {
    rivalId: 'night-owls',
    rivalName: 'Night Owls',
    rivalEmoji: '🌙',
    rivalColorVar: 'var(--pk-sub-physics)',
    rivalWeeklyXp: 6120,
  },
  'night-owls': {
    rivalId: 'jamb-2027',
    rivalName: 'JAMB 2027 Aces',
    rivalEmoji: '🏆',
    rivalColorVar: 'var(--pk-sub-english)',
    rivalWeeklyXp: 9540,
  },
}

export interface SquadLeaderRow {
  rank: number
  id: string
  name: string
  emoji: string
  colorVar: string
  weeklyXp: number
  members: number
  you?: boolean
}

export const squadLeaderboard: SquadLeaderRow[] = [
  { rank: 1, id: 'medic-minds', name: 'Medic Minds', emoji: '🩺', colorVar: 'var(--pk-sub-chem)', weeklyXp: 11240, members: 14 },
  { rank: 2, id: 'jamb-2027', name: 'JAMB 2027 Aces', emoji: '🏆', colorVar: 'var(--pk-sub-english)', weeklyXp: 9540, members: 18 },
  { rank: 3, id: 'night-owls', name: 'Night Owls', emoji: '🌙', colorVar: 'var(--pk-sub-physics)', weeklyXp: 6120, members: 9 },
  { rank: 4, id: 'ui-science', name: 'UI Science Squad', emoji: '🧪', colorVar: 'var(--pk-sub-bio)', weeklyXp: 4210, members: 4, you: true },
  { rank: 5, id: 'chem-queens', name: 'Chem Queens', emoji: '⚗️', colorVar: 'var(--pk-sub-maths)', weeklyXp: 3890, members: 7 },
]

export interface LeaderRow {
  rank: number
  name: string
  initials: string
  xp: number
  you?: boolean
}

export const leaderboard: LeaderRow[] = [
  { rank: 1, name: 'Ada Okoye', initials: 'A', xp: 1480 },
  { rank: 2, name: 'Yusuf Bello', initials: 'Y', xp: 1410 },
  { rank: 3, name: 'Chidi Eze', initials: 'C', xp: 1375 },
  { rank: 4, name: 'Zuri Ade', initials: 'Z', xp: 1320 },
  { rank: 5, name: 'Boma Peters', initials: 'B', xp: 1285 },
  { rank: 6, name: 'Halima Musa', initials: 'H', xp: 1240 },
  { rank: 7, name: 'Tobi Lawal', initials: 'T', xp: 1190 },
  { rank: 8, name: 'You', initials: 'Y', xp: 1105, you: true },
  { rank: 9, name: 'Ngozi Umeh', initials: 'N', xp: 1080 },
  { rank: 10, name: 'Sani Ibrahim', initials: 'S', xp: 1055 },
]

export interface Plan {
  id: string
  name: string
  price: string
  cadence: string
  blurb: string
  features: string[]
  highlight: boolean
}

export const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: '₦0',
    cadence: 'forever',
    blurb: 'Enough to start strong.',
    features: ['Full Repeated Topics access', 'Daily question + streak', '2 full mocks / month', 'Topic drills', 'Shareable score cards'],
    highlight: false,
  },
  {
    id: 'monthly',
    name: 'Monthly',
    price: '₦1,500',
    cadence: 'per month',
    blurb: 'Unlimited practice until JAMB.',
    features: ['Everything in Free', 'Unlimited mocks', 'Full review + spaced repetition', 'Offline packs', 'Advanced gap analytics'],
    highlight: true,
  },
  {
    id: 'exam',
    name: 'Till exam',
    price: '₦3,500',
    cadence: 'one payment',
    blurb: 'The whole 2027 run.',
    features: ['Everything in Monthly', 'Pay once, no renewal', 'Squad creation', 'Parent view'],
    highlight: false,
  },
]

export interface SquadSummary {
  id: string
  name: string
  emoji: string
  initial: string
  colorVar: string
  members: number
  weeklyXp: number
  targetXp: number
  rank: number
  privacy: 'Open' | 'Invite'
  joined: boolean
  description: string
}

export const squads: SquadSummary[] = [
  {
    id: 'ui-science',
    name: 'UI Science Squad',
    emoji: '🧪',
    initial: 'U',
    colorVar: 'var(--pk-sub-bio)',
    members: 4,
    weeklyXp: 4210,
    targetXp: 8000,
    rank: 4,
    privacy: 'Invite',
    joined: true,
    description: 'Biology and chemistry grinders at UI.',
  },
  {
    id: 'jamb-2027',
    name: 'JAMB 2027 Aces',
    emoji: '🏆',
    initial: 'J',
    colorVar: 'var(--pk-sub-english)',
    members: 18,
    weeklyXp: 9540,
    targetXp: 12000,
    rank: 2,
    privacy: 'Open',
    joined: false,
    description: 'Open squad for 2027 candidates nationwide.',
  },
  {
    id: 'night-owls',
    name: 'Night Owls',
    emoji: '🌙',
    initial: 'N',
    colorVar: 'var(--pk-sub-physics)',
    members: 9,
    weeklyXp: 6120,
    targetXp: 9000,
    rank: 3,
    privacy: 'Open',
    joined: false,
    description: 'Late-night study crew. Bring coffee.',
  },
]

export interface SquadMemberDetail {
  name: string
  initials: string
  weeklyXp: number
  role: 'Host' | 'Member'
  joined: string
  you?: boolean
}

export const squadMembersBySquad: Record<string, SquadMemberDetail[]> = {
  'ui-science': [
    { name: 'Ada Okoye', initials: 'A', weeklyXp: 1280, role: 'Member', joined: 'Jan 2027' },
    { name: 'You', initials: 'Y', weeklyXp: 1105, role: 'Host', joined: 'Jan 2027', you: true },
    { name: 'Boma Peters', initials: 'B', weeklyXp: 980, role: 'Member', joined: 'Feb 2027' },
    { name: 'Zuri Ade', initials: 'Z', weeklyXp: 845, role: 'Member', joined: 'Feb 2027' },
  ],
  'jamb-2027': [
    { name: 'Chidi Eze', initials: 'C', weeklyXp: 2240, role: 'Host', joined: 'Dec 2026' },
    { name: 'Halima Musa', initials: 'H', weeklyXp: 1980, role: 'Member', joined: 'Dec 2026' },
    { name: 'Sani Ibrahim', initials: 'S', weeklyXp: 1810, role: 'Member', joined: 'Jan 2027' },
    { name: 'Ngozi Umeh', initials: 'N', weeklyXp: 1600, role: 'Member', joined: 'Jan 2027' },
  ],
  'night-owls': [
    { name: 'Yusuf Bello', initials: 'Y', weeklyXp: 1700, role: 'Host', joined: 'Jan 2027' },
    { name: 'Tobi Lawal', initials: 'T', weeklyXp: 1520, role: 'Member', joined: 'Jan 2027' },
    { name: 'Zuri Ade', initials: 'Z', weeklyXp: 1210, role: 'Member', joined: 'Feb 2027' },
  ],
}

export interface SquadActivity {
  id: string
  text: string
  time: string
}

export const squadActivityBySquad: Record<string, SquadActivity[]> = {
  'ui-science': [
    { id: 'a1', text: 'You hit a new weekly XP high (1,105 XP).', time: '20m ago' },
    { id: 'a2', text: 'Ada cleared 12 review cards.', time: '1h ago' },
    { id: 'a3', text: 'Boma completed a Biology mock (62/100).', time: '2h ago' },
    { id: 'a4', text: 'Zuri joined the squad.', time: '1d ago' },
  ],
  'jamb-2027': [
    { id: 'b1', text: 'Chidi completed a Biology mock (71/100).', time: '15m ago' },
    { id: 'b2', text: 'Halima mastered Cell division.', time: '1h ago' },
    { id: 'b3', text: 'Sani joined the squad.', time: '1d ago' },
  ],
  'night-owls': [
    { id: 'c1', text: 'Yusuf set a new weekly target.', time: '10m ago' },
    { id: 'c2', text: 'Tobi cleared 8 review cards.', time: '2h ago' },
  ],
}

export const squadActivity: SquadActivity[] = squadActivityBySquad['ui-science'] ?? []

export type AchievementCategory = 'Academic' | 'Retention' | 'Social' | 'Competitive'

export interface Achievement {
  id: string
  title: string
  description: string
  category: AchievementCategory
  progress: number
  target: number
  reward: number
  claimed: boolean
}

export const achievements: Achievement[] = [
  {
    id: 'first-mock',
    title: 'First mock',
    description: 'Complete your first timed mock.',
    category: 'Academic',
    progress: 1,
    target: 1,
    reward: 50,
    claimed: true,
  },
  {
    id: 'streak-7',
    title: '7-day streak',
    description: 'Study for 7 days in a row.',
    category: 'Retention',
    progress: 7,
    target: 7,
    reward: 100,
    claimed: false,
  },
  {
    id: 'streak-30',
    title: '30-day streak',
    description: 'Keep a 30-day streak alive.',
    category: 'Retention',
    progress: 12,
    target: 30,
    reward: 250,
    claimed: false,
  },
  {
    id: 'squad-player',
    title: 'Squad player',
    description: 'Join a squad and score 500 gems in a week.',
    category: 'Social',
    progress: 1,
    target: 1,
    reward: 75,
    claimed: true,
  },
  {
    id: 'top-10',
    title: 'Top 10',
    description: 'Reach the top 10 on any leaderboard.',
    category: 'Competitive',
    progress: 6,
    target: 10,
    reward: 150,
    claimed: false,
  },
  {
    id: 'marks-master',
    title: 'Marks master',
    description: 'Master 5 high-yield Biology topics.',
    category: 'Academic',
    progress: 3,
    target: 5,
    reward: 200,
    claimed: false,
  },
]

export interface ReferralInvite {
  name: string
  status: 'Joined' | 'Studying' | 'Subscribed'
  date: string
}

export const referralProgram = {
  code: 'PREPKIT-TOBI',
  invited: 6,
  joined: 4,
  earned: 1200,
  milestones: [
    { id: 'm1', label: 'Invite 1 friend', reward: '100 gems', done: true },
    { id: 'm2', label: 'Invite 3 friends', reward: '1 free mock', done: true },
    { id: 'm3', label: 'Invite 5 friends', reward: 'Premium week', done: false },
  ],
  history: [
    { name: 'Zuri Ade', status: 'Subscribed', date: '2 days ago' },
    { name: 'Boma Peters', status: 'Studying', date: '5 days ago' },
    { name: 'Tobi Lawal', status: 'Joined', date: '1 week ago' },
    { name: 'Ngozi Umeh', status: 'Joined', date: '2 weeks ago' },
  ] satisfies ReferralInvite[],
}
