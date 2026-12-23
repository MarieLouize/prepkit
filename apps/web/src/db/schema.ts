import Dexie, { type Table } from 'dexie'
import type {
  Attempt,
  MockResult,
  OutboxItem,
  PackMeta,
  Profile,
  SrsCard,
  TopicMastery,
} from '@prepkit/shared'

export class PrepKitDB extends Dexie {
  profiles!: Table<Profile, string>
  attempts!: Table<Attempt, number>
  topicMastery!: Table<TopicMastery, string>
  srsCards!: Table<SrsCard, string>
  mocks!: Table<MockResult, string>
  packs!: Table<PackMeta, string>
  outbox!: Table<OutboxItem, number>

  constructor() {
    super('prepkit')
    this.version(1).stores({
      profiles: 'id',
      attempts: '++id, questionId, synced',
      topicMastery: 'topicId',
      srsCards: 'questionId, dueAt',
      mocks: 'id, at',
      packs: 'subject',
      outbox: '++id, kind, createdAt',
    })
  }
}

export const db = new PrepKitDB()
