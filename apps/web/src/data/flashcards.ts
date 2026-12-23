import { drillQuestions } from './mock'
import { slugify } from '../lib/slug'

export interface Flashcard {
  id: string
  frontTitle: string
  frontText: string
  backTitle: string
  backText: string
}

export interface FlashcardDeck {
  id: string
  title: string
  cards: Flashcard[]
}

const decks: Record<string, FlashcardDeck> = {
  'Cell biology': {
    id: 'cell-biology-deck',
    title: 'Cell biology essentials',
    cards: [
      {
        id: 'cb-f1',
        frontTitle: 'Definition',
        frontText: 'What is a cell?',
        backTitle: 'Definition',
        backText:
          'The **smallest structural and functional unit** of a living organism. It carries out all the processes of life.',
      },
      {
        id: 'cb-f2',
        frontTitle: 'Cell membrane',
        frontText: 'What is the job of the cell membrane?',
        backTitle: 'Function',
        backText:
          'It is **selectively permeable** — it controls what enters and leaves the cell.',
      },
      {
        id: 'cb-f3',
        frontTitle: 'Nucleus',
        frontText: 'What does the nucleus do?',
        backTitle: 'Function',
        backText: 'Stores **DNA** and controls the activities of the cell.',
      },
      {
        id: 'cb-f4',
        frontTitle: 'Mitochondrion',
        frontText: 'Which organelle releases energy?',
        backTitle: 'Function',
        backText:
          'The **mitochondrion** carries out aerobic respiration and produces most of the cell’s ATP.',
      },
      {
        id: 'cb-f5',
        frontTitle: 'Ribosome',
        frontText: 'Where are proteins built?',
        backTitle: 'Function',
        backText: '**Ribosomes** assemble amino acids into proteins.',
      },
      {
        id: 'cb-f6',
        frontTitle: 'Golgi apparatus',
        frontText: 'What does the Golgi apparatus do?',
        backTitle: 'Function',
        backText: 'It **packages and modifies** proteins before they are transported.',
      },
    ],
  },
  Genetics: {
    id: 'genetics-deck',
    title: 'Genetics essentials',
    cards: [
      {
        id: 'gen-f1',
        frontTitle: 'Gene',
        frontText: 'What is a gene?',
        backTitle: 'Definition',
        backText: 'A section of **DNA** that codes for a trait.',
      },
      {
        id: 'gen-f2',
        frontTitle: 'Allele',
        frontText: 'What is an allele?',
        backTitle: 'Definition',
        backText: 'One of the different **versions** of the same gene.',
      },
      {
        id: 'gen-f3',
        frontTitle: 'Genotype vs phenotype',
        frontText: 'What is the difference between genotype and phenotype?',
        backTitle: 'Compare',
        backText:
          '**Genotype** is the genetic makeup (e.g. Tt). **Phenotype** is the observable trait.',
      },
      {
        id: 'gen-f4',
        frontTitle: 'Monohybrid cross',
        frontText: 'In a Tt × Tt cross, what is the tall : short ratio?',
        backTitle: 'Ratio',
        backText: '**3 : 1** — TT, Tt, Tt are tall and tt is short.',
      },
      {
        id: 'gen-f5',
        frontTitle: 'Heterozygous',
        frontText: 'What does heterozygous mean?',
        backTitle: 'Definition',
        backText: 'Two **different** alleles for the same gene, written Tt.',
      },
      {
        id: 'gen-f6',
        frontTitle: 'Meiosis',
        frontText: 'What does meiosis produce?',
        backTitle: 'Result',
        backText: '**Gametes** with half the chromosome number of the parent cell.',
      },
    ],
  },
}

function fallbackDeck(topic: string): FlashcardDeck {
  const questions = drillQuestions(topic)
  return {
    id: `deck-${slugify(topic)}`,
    title: `${topic} flashcards`,
    cards: questions.map((question, i) => {
      const answerText = question.options[question.answer]
      return {
        id: question.id || `card-${i + 1}`,
        frontTitle: `Question ${i + 1}`,
        frontText: question.stem,
        backTitle: 'Answer',
        backText: `**${question.answer}. ${answerText}**\n\n${question.explanation}`,
      }
    }),
  }
}

export function deckForTopic(topic: string): FlashcardDeck {
  return decks[topic] ?? fallbackDeck(topic)
}
