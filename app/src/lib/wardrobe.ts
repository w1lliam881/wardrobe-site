import type { Filters, Item, SortKey } from './types'

const norm = (s: string) => s.toLocaleLowerCase('sv-SE')
const alive = (i: Item) => i.deletedAt === null

export function filterItems(items: Item[], f: Filters): Item[] {
  const q = norm(f.query.trim())
  return items.filter(i => {
    if (!alive(i)) return false
    if (f.categories.length && !f.categories.includes(i.category)) return false
    if (f.colors.length && !i.colors.some(c => f.colors.includes(c))) return false
    if (f.fits.length && (!i.fit || !f.fits.includes(i.fit))) return false
    if (f.conditions.length && (!i.condition || !f.conditions.includes(i.condition))) return false
    if (q) {
      const hay = norm([i.brand, i.model, i.category, i.size, i.notes, ...i.colors, ...i.tags].join(' '))
      if (!hay.includes(q)) return false
    }
    return true
  })
}

export function sortItems(items: Item[], sort: SortKey, wearCounts: Record<string, number>): Item[] {
  const out = [...items]
  const collator = new Intl.Collator('sv-SE', { sensitivity: 'base' })
  switch (sort) {
    case 'newest':
      return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'brand':
      return out.sort((a, b) => collator.compare(a.brand, b.brand))
    case 'price':
      return out.sort((a, b) => (b.purchasePrice ?? -1) - (a.purchasePrice ?? -1))
    case 'mostWorn':
      return out.sort((a, b) => (wearCounts[b.id] ?? 0) - (wearCounts[a.id] ?? 0))
  }
}

export function summarize(items: Item[]) {
  const live = items.filter(alive)
  return {
    count: live.length,
    totalPurchase: live.reduce((s, i) => s + (i.purchasePrice ?? 0), 0),
    totalResale: live.reduce((s, i) => s + (i.resaleValue ?? 0), 0),
  }
}

export function costPerWear(item: Item, wears: number): number | null {
  if (item.purchasePrice === null || wears <= 0) return null
  return Math.round(item.purchasePrice / wears)
}

export function nextCatalogNo(allItems: Item[]): number {
  return allItems.reduce((m, i) => Math.max(m, i.catalogNo), 0) + 1
}
