import type { Category, Item, Occasion, Outfit, Season, Slot } from './types'

const SLOT: Record<Category, Slot> = {
  'Jackor': 'outer', 'Överdelar': 'top', 'Tröjor': 'top', 'Skjortor': 'top',
  'Byxor': 'bottom', 'Jeans': 'bottom', 'Shorts': 'bottom', 'Skor': 'shoes', 'Accessoarer': 'acc',
}

export const slotOf = (c: Category): Slot => SLOT[c]

export function slotItems(items: Item[]): Record<Slot, Item[]> {
  const r: Record<Slot, Item[]> = { outer: [], top: [], bottom: [], shoes: [], acc: [] }
  for (const i of items) r[slotOf(i.category)].push(i)
  return r
}

export function liveItemsOf(outfit: Outfit, items: Item[]): Item[] {
  const byId = new Map(items.map(i => [i.id, i]))
  return outfit.itemIds.map(id => byId.get(id)).filter((i): i is Item => !!i && i.deletedAt === null)
}

export function outfitValue(outfit: Outfit, items: Item[]): number {
  return liveItemsOf(outfit, items).reduce((s, i) => s + (i.purchasePrice ?? 0), 0)
}

export function filterOutfits(outfits: Outfit[], occasion: Occasion | null, season: Season | null): Outfit[] {
  return outfits.filter(o =>
    o.deletedAt === null &&
    (!occasion || o.occasion === occasion) &&
    (!season || o.seasons.length === 0 || o.seasons.includes(season)))
}

export function toggleItem(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
}

/** How many saved looks each item is part of – the app's measure of what gets used. */
export function lookCounts(outfits: Outfit[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const o of outfits) if (o.deletedAt === null) for (const id of new Set(o.itemIds)) out[id] = (out[id] ?? 0) + 1
  return out
}
