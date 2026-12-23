import type { OptionKey } from '@prepkit/shared'

export interface DiagnosticQuestion {
  id: string
  topic: string
  stem: string
  options: Record<OptionKey, string>
  answer: OptionKey
  explanation: string
}

export const biologyDiagnostic: DiagnosticQuestion[] = [
  {
    id: 'bio-cell-1',
    topic: 'Cell biology',
    stem: 'Which organelle is the main site of ATP production in a eukaryotic cell?',
    options: {
      A: 'Nucleus',
      B: 'Mitochondrion',
      C: 'Ribosome',
      D: 'Golgi apparatus',
    },
    answer: 'B',
    explanation:
      'The mitochondrion carries out aerobic respiration and produces most of the cell’s ATP. The nucleus stores DNA, ribosomes build proteins, and the Golgi packages them.',
  },
  {
    id: 'bio-div-1',
    topic: 'Cell division',
    stem: 'During which stage of mitosis do chromosomes line up along the equator of the cell?',
    options: {
      A: 'Prophase',
      B: 'Metaphase',
      C: 'Anaphase',
      D: 'Telophase',
    },
    answer: 'B',
    explanation:
      'In metaphase, spindle fibres align the chromosomes along the cell’s equator (the metaphase plate). They separate in anaphase.',
  },
  {
    id: 'bio-gen-1',
    topic: 'Genetics',
    stem: 'Two heterozygous tall pea plants (Tt) are crossed. What ratio of tall to short offspring is expected?',
    options: {
      A: 'All tall',
      B: '3 tall : 1 short',
      C: '1 tall : 1 short',
      D: 'All short',
    },
    answer: 'B',
    explanation:
      'Tt × Tt gives TT, Tt, Tt and tt. Three offspring carry the dominant T (tall) and one is tt (short), so tall : short is 3 : 1.',
  },
  {
    id: 'bio-gen-2',
    topic: 'Genetics',
    stem: 'The basic unit of heredity is the:',
    options: {
      A: 'chromosome',
      B: 'gene',
      C: 'nucleus',
      D: 'allele',
    },
    answer: 'B',
    explanation:
      'A gene is the basic unit of heredity — a section of DNA that codes for a trait. Chromosomes carry many genes, and an allele is one version of a gene.',
  },
  {
    id: 'bio-eco-1',
    topic: 'Ecology',
    stem: 'Organisms that manufacture their own food in an ecosystem are called:',
    options: {
      A: 'consumers',
      B: 'decomposers',
      C: 'producers',
      D: 'predators',
    },
    answer: 'C',
    explanation:
      'Producers (mostly green plants) make food by photosynthesis. Consumers feed on other organisms, and decomposers break down dead matter.',
  },
  {
    id: 'bio-hum-1',
    topic: 'Human physiology',
    stem: 'Which part of the blood transports oxygen from the lungs to the tissues?',
    options: {
      A: 'Plasma',
      B: 'Red blood cells',
      C: 'White blood cells',
      D: 'Platelets',
    },
    answer: 'B',
    explanation:
      'Red blood cells contain haemoglobin, which binds oxygen in the lungs and releases it in the tissues. White cells fight infection, platelets clot blood, and plasma carries dissolved substances.',
  },
  {
    id: 'bio-pla-1',
    topic: 'Plant physiology',
    stem: 'The loss of water vapour from plant leaves through the stomata is called:',
    options: {
      A: 'respiration',
      B: 'transpiration',
      C: 'translocation',
      D: 'photosynthesis',
    },
    answer: 'B',
    explanation:
      'Transpiration is the evaporation of water from leaves through stomata. Translocation moves sugars, respiration releases energy, and photosynthesis makes food.',
  },
  {
    id: 'bio-exc-1',
    topic: 'Excretion',
    stem: 'The functional unit of the kidney is the:',
    options: {
      A: 'neuron',
      B: 'nephron',
      C: 'alveolus',
      D: 'villus',
    },
    answer: 'B',
    explanation:
      'The nephron filters blood and forms urine. Neurons are nerve cells, alveoli are in the lungs, and villi line the small intestine.',
  },
  {
    id: 'bio-cell-2',
    topic: 'Cell biology',
    stem: 'Which organelle is the site of protein synthesis?',
    options: { A: 'Ribosome', B: 'Lysosome', C: 'Vacuole', D: 'Centriole' },
    answer: 'A',
    explanation:
      'Ribosomes assemble amino acids into proteins. Lysosomes digest waste, vacuoles store materials, and centrioles help with cell division.',
  },
  {
    id: 'bio-cell-3',
    topic: 'Cell biology',
    stem: 'The part of the cell that controls the movement of substances into and out of the cell is the:',
    options: { A: 'nucleus', B: 'cell membrane', C: 'cytoplasm', D: 'cell wall' },
    answer: 'B',
    explanation:
      'The cell membrane is selectively permeable and controls what enters and leaves. The nucleus controls activities, and the cell wall gives support in plants.',
  },
  {
    id: 'bio-div-2',
    topic: 'Cell division',
    stem: 'The type of cell division that produces gametes with half the chromosome number is:',
    options: { A: 'mitosis', B: 'meiosis', C: 'binary fission', D: 'budding' },
    answer: 'B',
    explanation:
      'Meiosis is a reduction division: it halves the chromosome number to form gametes. Mitosis produces identical body cells.',
  },
  {
    id: 'bio-gen-3',
    topic: 'Genetics',
    stem: 'The genotype of an organism that is heterozygous for a trait is written as:',
    options: { A: 'TT', B: 'Tt', C: 'tt', D: 'T' },
    answer: 'B',
    explanation:
      'Heterozygous means two different alleles for the same gene, written Tt. TT and tt are homozygous, and T alone is just an allele symbol.',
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
    id: 'bio-rep-2',
    topic: 'Reproduction',
    stem: 'The male gamete in humans is the:',
    options: { A: 'ovum', B: 'sperm', C: 'zygote', D: 'embryo' },
    answer: 'B',
    explanation:
      'The sperm is the male gamete. The ovum is the female gamete, and the zygote forms after they fuse.',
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
    id: 'bio-tra-2',
    topic: 'Transport',
    stem: 'The blood vessel that carries blood away from the heart is an:',
    options: { A: 'vein', B: 'artery', C: 'capillary', D: 'venule' },
    answer: 'B',
    explanation:
      'Arteries carry blood away from the heart under high pressure. Veins return blood to the heart, and capillaries allow exchange with tissues.',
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
    id: 'bio-coo-2',
    topic: 'Coordination',
    stem: 'The “master gland” of the endocrine system is the:',
    options: { A: 'thyroid', B: 'pituitary', C: 'adrenal', D: 'pancreas' },
    answer: 'B',
    explanation:
      'The pituitary gland releases hormones that control other glands, so it is called the master gland. It sits at the base of the brain.',
  },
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
    id: 'bio-nut-2',
    topic: 'Nutrition',
    stem: 'A deficiency of vitamin C causes:',
    options: { A: 'rickets', B: 'scurvy', C: 'night blindness', D: 'beri-beri' },
    answer: 'B',
    explanation:
      'Lack of vitamin C causes scurvy (bleeding gums and poor wound healing). Rickets is from vitamin D, night blindness from vitamin A, and beri-beri from vitamin B1.',
  },
  {
    id: 'bio-eco-2',
    topic: 'Ecology',
    stem: 'Organisms that break down dead plants and animals and return nutrients to the soil are:',
    options: { A: 'producers', B: 'consumers', C: 'decomposers', D: 'herbivores' },
    answer: 'C',
    explanation:
      'Decomposers such as bacteria and fungi break down dead matter and recycle nutrients. Producers make food, while consumers feed on other organisms.',
  },
  {
    id: 'bio-hum-2',
    topic: 'Human physiology',
    stem: 'Gas exchange in the lungs takes place in the:',
    options: { A: 'bronchi', B: 'trachea', C: 'alveoli', D: 'larynx' },
    answer: 'C',
    explanation:
      'Alveoli are tiny air sacs with thin walls and a rich blood supply, ideal for exchanging oxygen and carbon dioxide. The trachea and bronchi are airways only.',
  },
  {
    id: 'bio-pla-2',
    topic: 'Plant physiology',
    stem: 'Photosynthesis takes place mainly in the:',
    options: { A: 'mitochondria', B: 'chloroplasts', C: 'ribosomes', D: 'nucleus' },
    answer: 'B',
    explanation:
      'Chloroplasts contain chlorophyll, which traps light energy for photosynthesis. Mitochondria release energy through respiration.',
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
