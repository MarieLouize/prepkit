import type { OutboxItem } from '@prepkit/shared'
import { db } from './schema'

export async function enqueue(item: Omit<OutboxItem, 'id' | 'createdAt'>): Promise<number> {
  return db.outbox.add({ ...item, createdAt: Date.now() })
}

export async function flushOutbox(
  send: (item: OutboxItem) => Promise<void>,
): Promise<void> {
  const items = await db.outbox.orderBy('createdAt').toArray()
  for (const item of items) {
    try {
      await send(item)
      if (item.id !== undefined) await db.outbox.delete(item.id)
    } catch {
      break
    }
  }
}
