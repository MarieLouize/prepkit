import type { SubjectCode } from './question'

export type PackTier = 'lite' | 'full'

export interface PackMeta {
  subject: SubjectCode
  edition: string
  tier: PackTier
  bytes: number
  topics: string[]
  questionIds: string[]
  checksum: string
  installedAt?: number
}
