import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import type { MessageRecord } from './types'

interface LocalChatDB extends DBSchema {
  messages: {
    key: string
    value: MessageRecord
    indexes: {
      'by-conversation': string
      'by-timestamp': number
    }
  }
}

const DB_NAME = 'localchat'
const DB_VERSION = 1
let dbPromise: Promise<IDBPDatabase<LocalChatDB>> | null = null

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<LocalChatDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('messages')) {
          const store = db.createObjectStore('messages', { keyPath: 'id' })
          store.createIndex('by-conversation', 'conversationId')
          store.createIndex('by-timestamp', 'timestamp')
        }
      },
    })
  }

  return dbPromise
}

export async function saveMessage(message: MessageRecord) {
  const db = await getDb()
  await db.put('messages', message)
}

export async function getRecentMessages(limit = 10) {
  const db = await getDb()
  const tx = db.transaction('messages', 'readonly')
  const index = tx.store.index('by-timestamp')
  const messages = await index.getAll()
  await tx.done

  return messages.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit)
}
