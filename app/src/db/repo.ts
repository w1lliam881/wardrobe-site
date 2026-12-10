import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from './db'
import { processImage } from '../lib/image'
import { localDate } from '../lib/format'
import { nextCatalogNo } from '../lib/wardrobe'
import type { Item, Outfit } from '../lib/types'

const now = () => new Date().toISOString()

export type ItemDraft = Omit<Item, 'id' | 'catalogNo' | 'createdAt' | 'updatedAt' | 'deletedAt'> & { id?: string }

export function useItems(): Item[] | undefined {
  return useLiveQuery(() => db.items.toArray(), [])
}

export async function saveItem(draft: ItemDraft): Promise<string> {
  return db.transaction('rw', db.items, async () => {
    if (draft.id) {
      const existing = await db.items.get(draft.id)
      if (!existing) throw new Error('Plagget finns inte längre.')
      await db.items.put({ ...existing, ...draft, id: existing.id, updatedAt: now() })
      return existing.id
    }
    const all = await db.items.toArray()
    const t = now()
    const item: Item = { ...draft, id: crypto.randomUUID(), catalogNo: nextCatalogNo(all), createdAt: t, updatedAt: t, deletedAt: null }
    await db.items.add(item)
    return item.id
  })
}

export async function deleteItem(id: string): Promise<void> {
  const t = now()
  await db.items.update(id, { deletedAt: t, updatedAt: t })
}

export async function logWear(itemId: string, date = localDate()): Promise<void> {
  const t = now()
  await db.wearLogs.add({ id: crypto.randomUUID(), itemId, date, createdAt: t, updatedAt: t, deletedAt: null })
}

export async function undoWear(itemId: string, date = localDate()): Promise<void> {
  const log = (await db.wearLogs.where('itemId').equals(itemId).toArray()).find(l => l.date === date && !l.deletedAt)
  if (log) await db.wearLogs.update(log.id, { deletedAt: now(), updatedAt: now() })
}

export function useWearLogs() {
  return useLiveQuery(() => db.wearLogs.filter(l => !l.deletedAt).toArray(), []) ?? []
}

export function useWearCounts(): Record<string, number> {
  const logs = useWearLogs()
  const counts: Record<string, number> = {}
  for (const l of logs) counts[l.itemId] = (counts[l.itemId] ?? 0) + 1
  return counts
}

export async function saveImage(file: Blob): Promise<string> {
  const { full, thumb } = await processImage(file)
  const id = crypto.randomUUID()
  await db.images.add({ id, full, thumb, createdAt: now() })
  return id
}

export function useImageUrl(id: string | null, size: 'full' | 'thumb'): string | null {
  const img = useLiveQuery(() => (id ? db.images.get(id) : undefined), [id])
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!img) { setUrl(null); return }
    const u = URL.createObjectURL(img[size])
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [img, size])
  return url
}

export type OutfitDraft = Pick<Outfit, 'name' | 'itemIds' | 'occasion' | 'seasons' | 'notes'> & { id?: string }

export function useOutfits(): Outfit[] | undefined {
  return useLiveQuery(() => db.outfits.toArray(), [])
}

export async function saveOutfit(draft: OutfitDraft): Promise<string> {
  const t = now()
  if (draft.id) {
    const existing = await db.outfits.get(draft.id)
    if (!existing) throw new Error('Outfiten finns inte längre.')
    await db.outfits.put({ ...existing, ...draft, id: existing.id, updatedAt: t })
    return existing.id
  }
  const o: Outfit = { ...draft, id: crypto.randomUUID(), createdAt: t, updatedAt: t, deletedAt: null }
  await db.outfits.add(o)
  return o.id
}

export async function deleteOutfit(id: string): Promise<void> {
  const t = now()
  await db.outfits.update(id, { deletedAt: t, updatedAt: t })
}

/** Logs a wear for every item in the outfit (skips items already logged today). */
export async function logOutfitWear(outfit: Outfit, itemIds: string[], date = localDate()): Promise<void> {
  await db.transaction('rw', db.wearLogs, async () => {
    const t = now()
    for (const itemId of itemIds) {
      const already = (await db.wearLogs.where('itemId').equals(itemId).toArray()).some(l => l.date === date && !l.deletedAt)
      if (!already) await db.wearLogs.add({ id: crypto.randomUUID(), itemId, outfitId: outfit.id, date, createdAt: t, updatedAt: t, deletedAt: null })
    }
  })
}

export async function undoOutfitWear(outfit: Outfit, date = localDate()): Promise<void> {
  const t = now()
  const logs = (await db.wearLogs.where('outfitId').equals(outfit.id).toArray()).filter(l => l.date === date && !l.deletedAt)
  await Promise.all(logs.map(l => db.wearLogs.update(l.id, { deletedAt: t, updatedAt: t })))
}
