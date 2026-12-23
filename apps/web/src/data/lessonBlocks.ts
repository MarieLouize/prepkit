import type { OptionKey } from '@prepkit/shared'
import { allLessons, type LessonContent } from './mock'

export type QuizBlock =
  | {
      id: string
      type: 'quiz'
      quizType: 'mcq'
      question: string
      options: string[]
      correctIndex: number
      explanation: string
      hint?: string
    }
  | {
      id: string
      type: 'quiz'
      quizType: 'fill_blank'
      question: string
      answers: string[]
      explanation: string
      hint?: string
    }
  | {
      id: string
      type: 'quiz'
      quizType: 'drag_drop'
      question: string
      pairs: { item: string; match: string }[]
      explanation: string
      hint?: string
    }

export type LessonBlock =
  | { id: string; type: 'intro'; title: string; objectives: string[]; body?: string }
  | { id: string; type: 'text'; heading?: string; content: string }
  | { id: string; type: 'important'; title?: string; content: string }
  | { id: string; type: 'keyterm'; term: string; definition: string }
  | {
      id: string
      type: 'worked_example'
      title?: string
      steps: { label: string; content: string }[]
    }
  | { id: string; type: 'misconception'; wrong: string; right: string }
  | { id: string; type: 'summary'; points: string[] }
  | { id: string; type: 'flashcard'; cards: { front: string; back: string }[] }
  | QuizBlock

/** Friendly lesson names per topic (replaces raw section headings). */
const lessonNames: Record<string, string[]> = {
  'Cell biology': ['Inside the cell', 'Organelles and their jobs', 'Cell structure traps'],
  Genetics: ['Genes, alleles and inheritance', 'Monohybrid crosses', 'Genetics wording traps'],
  'Human physiology': ['Systems that keep you alive', 'How JAMB tests physiology', 'Physiology traps'],
  Ecology: ['Ecosystems and energy flow', 'JAMB ecology questions', 'Ecology traps'],
  'Plant physiology': ['How plants make and move food', 'JAMB plant physiology questions', 'Plant physiology traps'],
  'Cell division': ['Mitosis step by step', 'Meiosis and gamete formation', 'Cell division traps'],
  Nutrition: ['Nutrients and what they do', 'JAMB nutrition questions', 'Nutrition traps'],
  Excretion: ['Kidneys and waste removal', 'JAMB excretion questions', 'Excretion traps'],
  Reproduction: ['Reproduction in plants and humans', 'JAMB reproduction questions', 'Reproduction traps'],
  Transport: ['Transport in plants and animals', 'JAMB transport questions', 'Transport traps'],
  Evolution: ['Evolution and natural selection', 'JAMB evolution questions', 'Evolution traps'],
}

export function lessonSubtopicNames(topic: string): string[] {
  return (
    lessonNames[topic] ?? [
      `${topic}: the essentials`,
      `How JAMB tests ${topic}`,
      `${topic}: common traps`,
    ]
  )
}

const cellBiology: LessonBlock[][] = [
  // 1 — Inside the cell
  [
    {
      id: 'cb0-intro',
      type: 'intro',
      title: 'Inside the cell',
      body: 'Every living thing is built from cells. In this lesson you will see what a cell is and why JAMB keeps asking about it.',
      objectives: [
        'Define a cell in one sentence',
        'Name the main parts of a cell',
        'Spot a cell question quickly',
      ],
    },
    {
      id: 'cb0-text',
      type: 'text',
      heading: 'The big idea',
      content:
        'A **cell** is the smallest unit that can carry out all the processes of life. It takes in nutrients, releases energy, builds proteins and responds to its environment.\n\nThink of the cell as a *tiny factory* — every part has a job.\n\n- The **cell membrane** controls what enters and leaves\n- The **cytoplasm** is where reactions happen\n- The **nucleus** stores DNA and controls activities',
    },
    {
      id: 'cb0-keyterm',
      type: 'keyterm',
      term: 'Cell',
      definition: 'The smallest structural and functional unit of a living organism.',
    },
    {
      id: 'cb0-quiz',
      type: 'quiz',
      quizType: 'mcq',
      question: 'Which organelle is the main site of ATP production in a eukaryotic cell?',
      options: ['Nucleus', 'Mitochondrion', 'Ribosome', 'Golgi apparatus'],
      correctIndex: 1,
      explanation:
        'The mitochondrion carries out aerobic respiration and produces most of the cell’s ATP. The nucleus stores DNA, ribosomes build proteins, and the Golgi packages them.',
      hint: 'ATP is made during respiration.',
    },
    {
      id: 'cb0-summary',
      type: 'summary',
      points: [
        'A cell is the smallest unit of life.',
        'The membrane controls entry; the nucleus controls activity.',
        'Mitochondria release energy from respiration.',
      ],
    },
  ],
  // 2 — Organelles and their jobs
  [
    {
      id: 'cb1-text',
      type: 'text',
      heading: 'A job for every organelle',
      content:
        'JAMB often asks you to match an organelle to its function. Learn each part by its **job**, then by its position.\n\n- **Ribosome** → builds proteins\n- **Mitochondrion** → releases energy\n- **Golgi apparatus** → packages and modifies proteins\n- **Lysosome** → digests waste',
    },
    {
      id: 'cb1-worked',
      type: 'worked_example',
      title: 'Matching organelles to jobs',
      steps: [
        { label: 'Step 1', content: 'Read the job in the question: “builds proteins”.' },
        { label: 'Step 2', content: 'Recall that proteins are assembled on **ribosomes**.' },
        { label: 'Step 3', content: 'Check the options and choose the ribosome.' },
      ],
    },
    {
      id: 'cb1-flash',
      type: 'flashcard',
      cards: [
        { front: 'Which organelle builds proteins?', back: 'Ribosome' },
        { front: 'Which organelle packages proteins?', back: 'Golgi apparatus' },
        { front: 'Which organelle releases energy?', back: 'Mitochondrion' },
      ],
    },
    {
      id: 'cb1-quiz',
      type: 'quiz',
      quizType: 'fill_blank',
      question:
        'The [blank] carries out aerobic respiration and produces most of the cell’s [blank].',
      answers: ['mitochondrion', 'ATP'],
      explanation:
        'The mitochondrion is the site of aerobic respiration; it produces most of the cell’s ATP.',
      hint: 'One blank is an organelle, the other is an energy molecule.',
    },
    {
      id: 'cb1-summary',
      type: 'summary',
      points: [
        'Match each organelle to its function.',
        'Ribosome = proteins, mitochondrion = energy, Golgi = packaging.',
      ],
    },
  ],
  // 3 — Cell structure traps
  [
    {
      id: 'cb2-important',
      type: 'important',
      title: 'Exam-critical',
      content:
        'JAMB loves swapping similar organelles. Slow down when two options are both real cell parts.',
    },
    {
      id: 'cb2-misconception',
      type: 'misconception',
      wrong: 'The nucleus produces energy for the cell.',
      right: 'The mitochondrion produces energy. The nucleus stores DNA and controls activities.',
    },
    {
      id: 'cb2-quiz',
      type: 'quiz',
      quizType: 'drag_drop',
      question: 'Match each organelle to its job.',
      pairs: [
        { item: 'Ribosome', match: 'Builds proteins' },
        { item: 'Mitochondrion', match: 'Releases energy' },
        { item: 'Nucleus', match: 'Stores DNA' },
        { item: 'Golgi apparatus', match: 'Packages proteins' },
      ],
      explanation:
        'Ribosomes build proteins, mitochondria release energy, the nucleus stores DNA, and the Golgi packages proteins.',
      hint: 'Energy goes with respiration, proteins go with ribosomes.',
    },
    {
      id: 'cb2-summary',
      type: 'summary',
      points: [
        'Never confuse the mitochondrion with the ribosome.',
        'Read the exact job the question asks for.',
        'Check the trap options before answering.',
      ],
    },
  ],
]

const genetics: LessonBlock[][] = [
  // 1 — Genes, alleles and inheritance
  [
    {
      id: 'gen0-intro',
      type: 'intro',
      title: 'Genes, alleles and inheritance',
      body: 'Genetics questions test how traits pass from parents to offspring. Start with the vocabulary.',
      objectives: ['Define gene and allele', 'Tell homozygous from heterozygous', 'Use dominance correctly'],
    },
    {
      id: 'gen0-text',
      type: 'text',
      heading: 'The big idea',
      content:
        'A **gene** is a section of DNA that codes for a trait. Different versions of the same gene are called **alleles**.\n\n- A *dominant* allele shows even with one copy\n- A *recessive* allele shows only with two copies\n- **Heterozygous** means two different alleles (Tt)',
    },
    {
      id: 'gen0-keyterm',
      type: 'keyterm',
      term: 'Allele',
      definition: 'One of the different versions of the same gene.',
    },
    {
      id: 'gen0-quiz',
      type: 'quiz',
      quizType: 'mcq',
      question: 'The basic unit of heredity is the:',
      options: ['chromosome', 'gene', 'nucleus', 'allele'],
      correctIndex: 1,
      explanation:
        'A gene is the basic unit of heredity — a section of DNA that codes for a trait. Chromosomes carry many genes, and an allele is one version of a gene.',
      hint: 'It is a section of DNA, not a whole structure.',
    },
    {
      id: 'gen0-summary',
      type: 'summary',
      points: ['Gene = unit of heredity.', 'Allele = one version of a gene.', 'Dominant shows with one copy.'],
    },
  ],
  // 2 — Monohybrid crosses
  [
    {
      id: 'gen1-text',
      type: 'text',
      heading: 'Monohybrid crosses',
      content:
        'A cross between two heterozygotes (**Tt × Tt**) gives **TT, Tt, Tt, tt**.\n\nThree offspring show the dominant trait and one shows the recessive trait — a **3 : 1** ratio.',
    },
    {
      id: 'gen1-worked',
      type: 'worked_example',
      title: 'Worked example: Tt × Tt',
      steps: [
        { label: 'Step 1', content: 'Split each parent’s alleles: Tt gives T or t.' },
        { label: 'Step 2', content: 'Combine them: TT, Tt, Tt, tt.' },
        { label: 'Step 3', content: 'Count phenotypes: 3 tall, 1 short → 3 : 1.' },
      ],
    },
    {
      id: 'gen1-flash',
      type: 'flashcard',
      cards: [
        { front: 'Tt × Tt — tall : short ratio?', back: '3 : 1' },
        { front: 'What is the genotype of a heterozygote?', back: 'Tt' },
      ],
    },
    {
      id: 'gen1-quiz',
      type: 'quiz',
      quizType: 'fill_blank',
      question: 'In a Tt × Tt cross, [blank] of the four offspring are expected to show the recessive trait.',
      answers: ['1', 'one'],
      explanation:
        'Only tt shows the recessive trait, and it is one of the four possible outcomes — a 1 in 4 chance.',
      hint: 'Write out all four combinations first.',
    },
    {
      id: 'gen1-summary',
      type: 'summary',
      points: ['Tt × Tt → TT, Tt, Tt, tt.', 'Phenotype ratio 3 tall : 1 short.', 'Recessive only shows as tt.'],
    },
  ],
  // 3 — Genetics wording traps
  [
    {
      id: 'gen2-important',
      type: 'important',
      title: 'Exam-critical',
      content: 'A gene and an allele are not the same thing. JAMB swaps them in the options.',
    },
    {
      id: 'gen2-misconception',
      type: 'misconception',
      wrong: 'An allele is the same as a gene.',
      right: 'A gene is the unit of heredity; an allele is one version of that gene.',
    },
    {
      id: 'gen2-quiz',
      type: 'quiz',
      quizType: 'drag_drop',
      question: 'Match each term to its meaning.',
      pairs: [
        { item: 'Gene', match: 'Unit of heredity' },
        { item: 'Allele', match: 'Version of a gene' },
        { item: 'Genotype', match: 'Genetic makeup (e.g. Tt)' },
        { item: 'Phenotype', match: 'Observable trait' },
      ],
      explanation:
        'A gene is the unit of heredity; an allele is one version of it. Genotype is the genetic makeup and phenotype is the observable trait.',
      hint: 'Phenotype is what you can see.',
    },
    {
      id: 'gen2-summary',
      type: 'summary',
      points: [
        'Gene ≠ allele.',
        'Genotype = letters, phenotype = visible trait.',
        'Read the wording before answering.',
      ],
    },
  ],
]

const blockSets: Record<string, LessonBlock[][]> = {
  'cell-biology': cellBiology,
  genetics,
}

function genericBlocks(lesson: LessonContent, part: number): LessonBlock[] {
  const section = lesson.sections[Math.min(part, lesson.sections.length - 1)] ?? lesson.sections[0]!
  const question = lesson.checkpoints[part] ?? lesson.checkpoints[0]
  const blocks: LessonBlock[] = [
    { id: `text-${part}`, type: 'text', heading: section.heading, content: section.body },
  ]
  if (question) {
    const keys: OptionKey[] = ['A', 'B', 'C', 'D']
    blocks.push({
      id: `quiz-${part}`,
      type: 'quiz',
      quizType: 'mcq',
      question: question.stem,
      options: keys.map((key) => question.options[key]),
      correctIndex: keys.indexOf(question.answer),
      explanation: question.explanation,
      hint: 'Eliminate options that do not match the key term.',
    })
  }
  blocks.push({
    id: `summary-${part}`,
    type: 'summary',
    points: [
      `Key idea: ${section.body.split('.')[0]}.`,
      'Try the checkpoint to lock it in.',
    ],
  })
  return blocks
}

export function blocksForLesson(lessonId: string, part = 0): { title: string; blocks: LessonBlock[] } {
  const lesson = allLessons[lessonId]
  const title = lesson
    ? (lessonSubtopicNames(lesson.topic)[part] ?? lesson.title)
    : 'Lesson'
  const specific = blockSets[lessonId]?.[part]
  if (specific) return { title, blocks: specific }
  const source = lesson ?? allLessons['cell-biology']!
  return { title, blocks: genericBlocks(source, part) }
}
