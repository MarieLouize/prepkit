import { biologyMarksMap } from './mock'
import { allSubjects, subjectBySlug, type SubjectMeta } from './subjects'
import { slugify } from '../lib/slug'

export interface SyllabusTopic {
  topic: string
  /** Share of recent JAMB questions on this topic. Only known for authored subjects. */
  yieldPct?: number
  questions?: number
  mastery?: number
}

/**
 * Biology is the authored subject in this build. Its syllabus and
 * past-question stats come from the Marks Map analysis.
 */
const curated: Record<string, string[]> = {
  ENG: [
    'Comprehension',
    'Cloze Test',
    'Summary and Passage Synthesis',
    'Synonyms',
    'Antonyms',
    'Homonyms and Vocabulary in Context',
    'Idioms and Figurative Usage',
    'Sentence Interpretation',
    'Word Classes and Functions',
    'Tense, Aspect and Mood',
    'Concord and Question Tags',
    'Prepositions and Phrasal Verbs',
    'Comparison and Adjective Order',
    'Voice and Reported Speech',
    'Spelling and Punctuation',
    'Grammar and Sentence Completion',
    'Vowels and Diphthongs',
    'Consonants and Clusters',
    'Rhymes, Homophones and Phonetic Symbols',
    'Word Stress',
    'Intonation and Emphatic Stress',
  ],
  CHE: [
    'Matter and separation',
    'Atomic structure',
    'Chemical bonding',
    'Stoichiometry',
    'Acids, bases and salts',
    'Electrolysis',
    'Hydrocarbons',
    'Organic chemistry',
  ],
  PHY: [
    'Measurement',
    'Motion',
    'Forces',
    'Work, energy and power',
    'Waves',
    'Electricity',
    'Magnetism',
    'Modern physics',
  ],
  MAT: [
    'Number bases',
    'Indices and logarithms',
    'Algebra',
    'Geometry',
    'Trigonometry',
    'Statistics',
    'Probability',
    'Calculus',
  ],
  ECO: [
    'Demand and supply',
    'Elasticity',
    'Production',
    'Market structures',
    'National income',
    'Money and banking',
    'Public finance',
  ],
  GOV: [
    'Basic concepts',
    'Constitutions',
    'Organs of government',
    'Federalism',
    'Electoral systems',
    'Political parties',
    'Public administration',
  ],
  LIT: [
    'Drama: Types and Techniques',
    'Drama: Prescribed Texts and Textual Analysis',
    'Prose: Types and Narrative Techniques',
    'Prose: Prescribed Texts and Textual Analysis',
    'Poetry: Types and Poetic Devices',
    'Poetry: Appreciation and Prescribed Texts',
    'General Literary Terms and Principles',
    'Literary Appreciation',
  ],
  AGR: [
    'Crop production',
    'Soil science',
    'Animal husbandry',
    'Farm tools and machinery',
    'Agricultural economics',
    'Pest and disease control',
  ],
}

export function isAuthored(code: string): boolean {
  return code === 'BIO'
}

export function syllabusFor(code: string): SyllabusTopic[] {
  if (code === 'BIO') {
    return biologyMarksMap.map((topic) => ({
      topic: topic.topic,
      yieldPct: topic.yieldPct,
      questions: topic.questions,
      mastery: topic.mastery,
    }))
  }
  return (curated[code] ?? []).map((topic) => ({ topic, mastery: 0 }))
}

export interface ResolvedTopic {
  meta: SubjectMeta
  topic: SyllabusTopic
}

export function findTopicBySlug(subjectSlug: string, topicSlug: string): ResolvedTopic | undefined {
  const meta = subjectBySlug(subjectSlug)
  if (!meta) return undefined
  const topic = syllabusFor(meta.code).find((item) => slugify(item.topic) === topicSlug)
  if (!topic) return undefined
  return { meta, topic }
}

export function findTopicAnywhere(topicSlug: string): ResolvedTopic | undefined {
  for (const meta of allSubjects()) {
    const topic = syllabusFor(meta.code).find((item) => slugify(item.topic) === topicSlug)
    if (topic) return { meta, topic }
  }
  return undefined
}

/** Next topic on the subject path, using the same marks × gap ordering as the path page. */
export function nextTopicInPath(code: string, currentTopic: string): SyllabusTopic | undefined {
  const ordered = [...syllabusFor(code)].sort(
    (a, b) =>
      (b.yieldPct ?? 0) * (100 - (b.mastery ?? 0)) -
      (a.yieldPct ?? 0) * (100 - (a.mastery ?? 0)),
  )
  const index = ordered.findIndex((item) => item.topic === currentTopic)
  if (index === -1) return undefined
  return ordered[index + 1]
}
