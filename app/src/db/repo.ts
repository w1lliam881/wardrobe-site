import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from './db'
import { processImage } from '../lib/image'
import { localDate } from '../lib/format'
import { nextCatalogNo } from '../lib/wardrobe'
import { syncPlan } from '../lib/diary'
import type { BoardPin, DiaryEntry, Item, Outfit, RadarItem } from '../lib/types'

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
  await wearOn(date, [itemId])
}

export async function undoWear(itemId: string, date = localDate()): Promise<void> {
  await unwearOn(date, [itemId])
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

export type OutfitDraft = Pick<Outfit, 'name' | 'itemIds' | 'occasion' | 'seasons' | 'notes' | 'photoId'> & { id?: string }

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

/** Logs a wear for every item in the outfit, as part of that day's diary entry. */
export async function logOutfitWear(outfit: Outfit, itemIds: string[], date = localDate()): Promise<void> {
  await wearOn(date, itemIds, outfit.id)
}

export async function undoOutfitWear(outfit: Outfit, date = localDate()): Promise<void> {
  await unwearOn(date, outfit.itemIds)
}

// ── Diary ────────────────────────────────────────────────────────────────

export type EntryDraft = Pick<DiaryEntry, 'date' | 'itemIds' | 'photoId' | 'rating' | 'occasion' | 'note' | 'outfitId'>

export function useEntries(): DiaryEntry[] {
  return useLiveQuery(() => db.entries.filter(e => !e.deletedAt).toArray(), []) ?? []
}

async function entryOn(date: string): Promise<DiaryEntry | undefined> {
  return (await db.entries.where('date').equals(date).toArray()).find(e => !e.deletedAt)
}

/** Makes the day's wear logs match the entry (the entry is the truth for its day). */
async function syncLogs(e: Pick<DiaryEntry, 'id' | 'date' | 'itemIds' | 'outfitId'>) {
  const t = now()
  const logs = await db.wearLogs.where('date').equals(e.date).toArray()
  const plan = syncPlan(e, logs)
  await Promise.all(plan.remove.map(id => db.wearLogs.update(id, { deletedAt: t, updatedAt: t })))
  await db.wearLogs.bulkAdd(plan.add.map(itemId => ({ id: crypto.randomUUID(), itemId, date: e.date, entryId: e.id, outfitId: e.outfitId, createdAt: t, updatedAt: t, deletedAt: null })))
}

/** Creates or replaces the diary entry for a day and updates the wear counts. */
export async function saveEntry(d: EntryDraft): Promise<string> {
  return db.transaction('rw', db.entries, db.wearLogs, async () => {
    const t = now()
    const existing = await entryOn(d.date)
    const e: DiaryEntry = existing
      ? { ...existing, ...d, updatedAt: t }
      : { ...d, id: crypto.randomUUID(), createdAt: t, updatedAt: t, deletedAt: null }
    await db.entries.put(e)
    await syncLogs(e)
    return e.id
  })
}

export async function deleteEntry(date: string): Promise<void> {
  await db.transaction('rw', db.entries, db.wearLogs, async () => {
    const t = now()
    const e = await entryOn(date)
    if (e) await db.entries.update(e.id, { deletedAt: t, updatedAt: t })
    await syncLogs({ id: e?.id ?? '', date, itemIds: [], outfitId: null })
  })
}

/** Adds items to a day (used by every "Bar idag" button). */
export async function wearOn(date: string, itemIds: string[], outfitId: string | null = null): Promise<void> {
  await db.transaction('rw', db.entries, db.wearLogs, async () => {
    const t = now()
    const existing = await entryOn(date)
    const fromLogs = existing ? [] : (await db.wearLogs.where('date').equals(date).toArray()).filter(l => !l.deletedAt).map(l => l.itemId)
    const base = existing?.itemIds ?? fromLogs
    const e: DiaryEntry = existing
      ? { ...existing, itemIds: [...new Set([...base, ...itemIds])], outfitId: existing.outfitId ?? outfitId, updatedAt: t }
      : { id: crypto.randomUUID(), date, itemIds: [...new Set([...base, ...itemIds])], photoId: null, rating: null, occasion: null, note: '', outfitId, createdAt: t, updatedAt: t, deletedAt: null }
    await db.entries.put(e)
    await syncLogs(e)
  })
}

export async function unwearOn(date: string, itemIds: string[]): Promise<void> {
  await db.transaction('rw', db.entries, db.wearLogs, async () => {
    const t = now()
    const existing = await entryOn(date)
    if (!existing) {
      const logs = (await db.wearLogs.where('date').equals(date).toArray()).filter(l => !l.deletedAt && itemIds.includes(l.itemId))
      await Promise.all(logs.map(l => db.wearLogs.update(l.id, { deletedAt: t, updatedAt: t })))
      return
    }
    const left = existing.itemIds.filter(id => !itemIds.includes(id))
    const empty = left.length === 0 && !existing.photoId && !existing.note && !existing.rating
    const e = { ...existing, itemIds: left, updatedAt: t, deletedAt: empty ? t : null }
    await db.entries.put(e)
    await syncLogs(e)
  })
}

// ── Radar ────────────────────────────────────────────────────────────────

export type RadarDraft = Omit<RadarItem, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'> & { id?: string }

export function useRadar(): RadarItem[] {
  return useLiveQuery(() => db.radar.filter(r => !r.deletedAt).toArray(), []) ?? []
}

export async function saveRadar(d: RadarDraft): Promise<string> {
  const t = now()
  if (d.id) {
    const existing = await db.radar.get(d.id)
    if (!existing) throw new Error('Spaningen finns inte längre.')
    await db.radar.put({ ...existing, ...d, id: existing.id, updatedAt: t })
    return existing.id
  }
  const r: RadarItem = { ...d, id: crypto.randomUUID(), createdAt: t, updatedAt: t, deletedAt: null }
  await db.radar.add(r)
  return r.id
}

export async function deleteRadar(id: string): Promise<void> {
  const t = now()
  await db.radar.update(id, { deletedAt: t, updatedAt: t })
}

// ── Board ────────────────────────────────────────────────────────────────

export type PinDraft = Omit<BoardPin, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'> & { id?: string }

export function usePins(): BoardPin[] {
  return useLiveQuery(() => db.pins.filter(p => !p.deletedAt).toArray(), []) ?? []
}

export async function savePin(d: PinDraft): Promise<string> {
  const t = now()
  if (d.id) {
    const existing = await db.pins.get(d.id)
    if (!existing) throw new Error('Nålen finns inte längre.')
    await db.pins.put({ ...existing, ...d, id: existing.id, updatedAt: t })
    return existing.id
  }
  const p: BoardPin = { ...d, id: crypto.randomUUID(), createdAt: t, updatedAt: t, deletedAt: null }
  await db.pins.add(p)
  return p.id
}

export async function deletePin(id: string): Promise<void> {
  const t = now()
  await db.pins.update(id, { deletedAt: t, updatedAt: t })
}

/** Reads the stored thumbnail of an image (for palette extraction). */
export async function imageThumb(id: string): Promise<Blob | undefined> {
  return (await db.images.get(id))?.thumb
}

// ── Settings ─────────────────────────────────────────────────────────────

export function useSetting(key: string): string | null | undefined {
  return useLiveQuery(async () => (await db.meta.get(key))?.value ?? null, [key])
}

export async function setSetting(key: string, value: string | null): Promise<void> {
  if (value === null) await db.meta.delete(key)
  else await db.meta.put({ key, value })
}

/** Stores a photo fetched from elsewhere (already a Blob). */
export async function saveImageBlob(blob: Blob): Promise<string> {
  return saveImage(blob)
}
