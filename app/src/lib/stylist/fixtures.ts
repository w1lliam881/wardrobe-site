import type { Category, Condition, Item, Outfit, WearLog } from '../types'

let n = 0
export function mkItem(o: Partial<Item> & { category: Category }): Item {
  n++
  return {
    id: o.id ?? `i${n}`, catalogNo: n, brand: 'B', model: o.model ?? `m${n}`, size: 'M', colors: ['Svart'], fit: null,
    condition: null as Condition | null, purchasePrice: 500, resaleValue: null, purchaseDate: null, tags: [], notes: '', imageId: null,
    createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', deletedAt: null, ...o,
  }
}
export function mkWear(itemId: string, date: string): WearLog {
  return { id: `w-${itemId}-${date}`, itemId, date, createdAt: date, updatedAt: date, deletedAt: null }
}
export function mkOutfit(itemIds: string[]): Outfit {
  return { id: `o-${itemIds.join('-')}`, name: 'x', itemIds, occasion: null, seasons: [], notes: '', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', deletedAt: null }
}
