import Dexie, { type EntityTable } from 'dexie'
import type { BoardPin, DiaryEntry, Item, Outfit, RadarItem, StoredImage, WearLog } from '../lib/types'

export const db = new Dexie('garderoben') as Dexie & {
  items: EntityTable<Item, 'id'>
  wearLogs: EntityTable<WearLog, 'id'>
  images: EntityTable<StoredImage, 'id'>
  outfits: EntityTable<Outfit, 'id'>
  meta: EntityTable<{ key: string; value: string }, 'key'>
  entries: EntityTable<DiaryEntry, 'id'>
  radar: EntityTable<RadarItem, 'id'>
  pins: EntityTable<BoardPin, 'id'>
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

db.version(3).stores({
  items: 'id, catalogNo, category, updatedAt, deletedAt',
  wearLogs: 'id, itemId, date, updatedAt, outfitId, entryId',
  images: 'id',
  meta: 'key',
  outfits: 'id, updatedAt, deletedAt',
  entries: 'id, date, updatedAt, deletedAt',
  radar: 'id, updatedAt, deletedAt',
  pins: 'id, updatedAt, deletedAt',
})
