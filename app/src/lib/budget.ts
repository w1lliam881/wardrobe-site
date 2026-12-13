import type { Item, RadarItem } from './types'

const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']

export interface BudgetState { monthly: number; spent: number; left: number; month: string }

/** Money spent on clothes this calendar month: items with a purchase date in the month. */
export function spentInMonth(items: Item[], today: string): number {
  const ym = today.slice(0, 7)
  return items.filter(i => i.deletedAt === null && i.purchaseDate?.startsWith(ym)).reduce((s, i) => s + (i.purchasePrice ?? 0), 0)
}

export function budgetState(monthly: number | null, items: Item[], today: string): BudgetState | null {
  if (!monthly || monthly <= 0) return null
  const spent = spentInMonth(items, today)
  return { monthly, spent, left: monthly - spent, month: MONTHS[Number(today.slice(5, 7)) - 1] }
}

export const costOf = (r: Pick<RadarItem, 'price' | 'extraCost'>) => (r.price == null ? null : r.price + (r.extraCost ?? 0))

export interface InterestProfile { count: number; categories: [string, number][]; colors: [string, number][]; brands: [string, number][]; avgPrice: number | null; dropped: number; bought: number }

/** What the person keeps looking at: everything that has been on the radar, decided or not. */
export function interestProfile(radar: RadarItem[]): InterestProfile {
  const live = radar.filter(r => !r.deletedAt)
  const tally = (keys: string[]) => {
    const m = new Map<string, number>()
    for (const k of keys) if (k) m.set(k, (m.get(k) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
  }
  const priced = live.filter(r => r.price)
  return {
    count: live.length,
    categories: tally(live.map(r => r.category)),
    colors: tally(live.map(r => r.colors[0] ?? '')),
    brands: tally(live.map(r => r.brand.trim())),
    avgPrice: priced.length ? Math.round(priced.reduce((s, r) => s + r.price!, 0) / priced.length) : null,
    dropped: live.filter(r => r.status === 'dropped').length,
    bought: live.filter(r => r.status === 'bought').length,
  }
}
