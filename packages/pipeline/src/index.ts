import { buildMarksMap } from './marks-map'
import { buildPack } from './pack'
import { parseQuestions } from './parse'
import { tagQuestions } from './tag'

export { buildMarksMap, buildPack, parseQuestions, tagQuestions }

const stages = [
  'acquire',
  'extract',
  'normalize',
  'verify',
  'tag',
  'explain',
  'marks-map',
  'pack',
]

console.log('PrepKit pipeline — stages:', stages.join(' → '))
console.log('Marks Map smoke test cells:', buildMarksMap([], []).length)
console.log('Next: implement parse → tag → verify, then generate the Biology pack.')
