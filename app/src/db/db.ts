import Dexie, { type EntityTable } from 'dexie'
import type { Item, Outfit, StoredImage, WearLog } from '../lib/types'

export const db = new Dexie('garderoben') as Dexie & {
  items: EntityTable<Item, 'id'>
  wearLogs: EntityTable<WearLog, 'id'>
  images: EntityTable<StoredImage, 'id'>
  outfits: EntityTable<Outfit, 'id'>
  meta: EntityTable<{ key: string; value: string }, 'key'>
}

db.version(1).stores({
  items: 'id, catalogNo, category, updatedAt, deletedAt',
  wearLogs: 'id, itemId, date, updatedAt',
  images: 'id',
  meta: 'key',
})

db.version(2).stores({
  items: 'id, catalogNo, category, updatedAt, deletedAt',
  wearLogs: 'id, itemId, date, updatedAt, outfitId',
  images: 'id',
  meta: 'key',
  outfits: 'id, updatedAt, deletedAt',
})
