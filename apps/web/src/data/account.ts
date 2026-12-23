export interface OfflinePack {
  id: string
  subject: string
  version: string
  sizeMB: number
  description: string
}

export const offlinePacks: OfflinePack[] = [
  {
    id: 'bio-2027',
    subject: 'Biology',
    version: '2027.1',
    sizeMB: 12,
    description: 'Lessons, 120 questions, diagrams and explanations.',
  },
  {
    id: 'eng-2027',
    subject: 'English',
    version: '2027.1',
    sizeMB: 9,
    description: 'Comprehension, lexis and structure, oral forms.',
  },
]

export interface Faq {
  question: string
  answer: string
}

export const faqs: Faq[] = [
  {
    question: 'Does PrepKit work without data?',
    answer:
      'Yes. Once a subject pack is downloaded, lessons, drills and mocks work offline. Your progress syncs when you reconnect.',
  },
  {
    question: 'How is my predicted score calculated?',
    answer:
      'We combine your mock accuracy with the past-question concentration of each topic to estimate a JAMB score and percentile.',
  },
  {
    question: 'Is PrepKit affiliated with JAMB?',
    answer:
      'No. PrepKit is an independent study tool. We verify exam facts carefully but are not affiliated with JAMB, WAEC or NECO.',
  },
  {
    question: 'Can I cancel my subscription?',
    answer:
      'Yes. Cancel anytime from Settings → Subscription. You keep access until the end of the paid period.',
  },
]

export const parentStudent = {
  id: 'tobi',
  name: 'Tobi Lawal',
  examYear: '2027',
  state: 'Oyo',
  streak: 9,
  studyMinutes: 340,
  mastery: 41,
  recentMocks: [
    { id: 'pm1', date: '2 days ago', predicted: 62 },
    { id: 'pm2', date: '5 days ago', predicted: 55 },
    { id: 'pm3', date: '1 week ago', predicted: 48 },
  ],
  weakTopics: [
    { topic: 'Human physiology', mastery: 32 },
    { topic: 'Genetics', mastery: 41 },
    { topic: 'Reproduction', mastery: 18 },
  ],
}
