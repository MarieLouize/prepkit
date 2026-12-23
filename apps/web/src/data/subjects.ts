export interface SubjectMeta {
  code: string
  name: string
  slug: string
  initial: string
  emoji: string
  colorVar: string
  tone:
    | 'mint'
    | 'sky'
    | 'coral'
    | 'butter'
    | 'peach'
    | 'lime'
    | 'lilac'
}

const catalog: Record<string, SubjectMeta> = {
  ENG: { code: 'ENG', name: 'English', slug: 'english', initial: 'E', emoji: '📖', colorVar: 'var(--pk-sub-english)', tone: 'coral' },
  BIO: { code: 'BIO', name: 'Biology', slug: 'biology', initial: 'B', emoji: '🌿', colorVar: 'var(--pk-sub-bio)', tone: 'lime' },
  CHE: { code: 'CHE', name: 'Chemistry', slug: 'chemistry', initial: 'C', emoji: '🧪', colorVar: 'var(--pk-sub-chem)', tone: 'mint' },
  PHY: { code: 'PHY', name: 'Physics', slug: 'physics', initial: 'P', emoji: '⚛️', colorVar: 'var(--pk-sub-physics)', tone: 'lilac' },
  MAT: { code: 'MAT', name: 'Mathematics', slug: 'mathematics', initial: 'M', emoji: '📐', colorVar: 'var(--pk-sub-maths)', tone: 'sky' },
  ECO: { code: 'ECO', name: 'Economics', slug: 'economics', initial: 'E', emoji: '📈', colorVar: 'var(--pk-sub-econ)', tone: 'butter' },
  GOV: { code: 'GOV', name: 'Government', slug: 'government', initial: 'G', emoji: '⚖️', colorVar: 'var(--pk-sub-gov)', tone: 'peach' },
  LIT: { code: 'LIT', name: 'Literature', slug: 'literature', initial: 'L', emoji: '📚', colorVar: 'var(--pk-sub-lit)', tone: 'lilac' },
  AGR: { code: 'AGR', name: 'Agricultural Science', slug: 'agricultural-science', initial: 'A', emoji: '🌾', colorVar: 'var(--pk-sub-econ)', tone: 'lime' },
}

export function subjectMeta(code: string): SubjectMeta | undefined {
  return catalog[code]
}

export function subjectsForCodes(codes: string[]): SubjectMeta[] {
  const seen = new Set<string>()
  const out: SubjectMeta[] = []
  for (const code of codes) {
    const meta = catalog[code]
    if (!meta || seen.has(meta.code)) continue
    seen.add(meta.code)
    out.push(meta)
  }
  return out
}

export function subjectBySlug(slug: string): SubjectMeta | undefined {
  return Object.values(catalog).find((item) => item.slug === slug)
}

export function allSubjects(): SubjectMeta[] {
  return Object.values(catalog)
}

/** Mastery (0–100) for a subject. Only Biology is authored in this build. */
export function subjectMastery(code: string): number {
  if (code === 'BIO') return 34
  return 0
}

export const topicEmojis: Record<string, string> = {
  'Cell biology': '🔬',
  Genetics: '🧬',
  'Human physiology': '🩺',
  Ecology: '🌍',
  'Plant physiology': '🌱',
  'Cell division': '🧫',
  Nutrition: '🍎',
  Excretion: '💧',
  Reproduction: '👶',
  Transport: '🚚',
  Evolution: '🦒',
}

export function topicEmoji(topic: string): string {
  return topicEmojis[topic] ?? '📘'
}
