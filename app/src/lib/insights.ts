import { addDays, weekOf } from './diary'
import { costPerWear } from './wardrobe'
import { CATEGORIES, COLORS, type Category, type Item, type WearLog } from './types'

export function wearCounts(wearLogs: WearLog[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const l of wearLogs) if (!l.deletedAt) m.set(l.itemId, (m.get(l.itemId) ?? 0) + 1)
  return m
}

export function byCategory(items: Item[], counts: Map<string, number>): { category: Category; wears: number; items: number }[] {
  return CATEGORIES.map(category => {
    const own = items.filter(i => i.category === category)
    return { category, items: own.length, wears: own.reduce((s, i) => s + (counts.get(i.id) ?? 0), 0) }
  }).filter(r => r.items > 0).sort((a, b) => b.wears - a.wears)
}

export function colorShare(items: Item[]): { name: string; hex: string; n: number }[] {
  return COLORS.map(c => ({ name: c.name, hex: c.hex, n: items.filter(i => i.colors[0] === c.name).length })).filter(c => c.n > 0).sort((a, b) => b.n - a.n)
}

export function cpwRanking(items: Item[], counts: Map<string, number>) {
  return items.filter(i => i.purchasePrice).map(i => ({ item: i, wears: counts.get(i.id) ?? 0, cpw: costPerWear(i, counts.get(i.id) ?? 0) }))
    .sort((a, b) => (a.cpw ?? Infinity) - (b.cpw ?? Infinity))
}

/** Weeks (Monday first) covering the last `weeks` weeks up to and including today's week. */
export function calendarWeeks(today: string, weeks: number): string[][] {
  const thisMonday = weekOf(today)[0]
  return Array.from({ length: weeks }, (_, w) => weekOf(addDays(thisMonday, (w - weeks + 1) * 7)))
}

export function wornShare(items: Item[], wearLogs: WearLog[], today: string, days = 30): number {
  if (!items.length) return 0
  const from = addDays(today, -days + 1)
  const worn = new Set(wearLogs.filter(l => !l.deletedAt && l.date >= from && l.date <= today).map(l => l.itemId))
  return items.filter(i => worn.has(i.id)).length / items.length
}
