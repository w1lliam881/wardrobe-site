import { RATING_WEIGHT, type DayRecord } from '../diary'
import type { Occasion, Outfit } from '../types'

export interface PairStat { a: string; b: string; n: number; love: number; meh: number; weight: number }

/** What the diary says about the person's taste: which items work together, which don't, and for what. */
export interface Taste {
  pairs: Map<string, PairStat>
  item: Map<string, number>
  occasion: Map<string, number>
}

export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

export function learnTaste(days: DayRecord[]): Taste {
  const pairs = new Map<string, PairStat>()
  const item = new Map<string, number>()
  const occasion = new Map<string, number>()
  for (const d of days) {
    const rating = d.entry?.rating ?? null
    const w = RATING_WEIGHT[rating ?? 'none']
    const ids = [...new Set(d.itemIds)]
    for (let x = 0; x < ids.length; x++) {
      if (rating === 'love') item.set(ids[x], (item.get(ids[x]) ?? 0) + 0.3)
      if (rating === 'meh') item.set(ids[x], (item.get(ids[x]) ?? 0) - 0.4)
      const occ = d.entry?.occasion
      if (occ && rating !== 'meh') occasion.set(`${ids[x]}|${occ}`, (occasion.get(`${ids[x]}|${occ}`) ?? 0) + (rating === 'love' ? 1 : 0.5))
      for (let y = x + 1; y < ids.length; y++) {
        const k = pairKey(ids[x], ids[y])
        const p = pairs.get(k) ?? { a: ids[x] < ids[y] ? ids[x] : ids[y], b: ids[x] < ids[y] ? ids[y] : ids[x], n: 0, love: 0, meh: 0, weight: 0 }
        p.n++; p.weight += w
        if (rating === 'love') p.love++
        if (rating === 'meh') p.meh++
        pairs.set(k, p)
      }
    }
  }
  return { pairs, item, occasion }
}

export const emptyTaste = (): Taste => ({ pairs: new Map(), item: new Map(), occasion: new Map() })

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Score adjustment for a combination, based on the diary. */
export function tasteScore(t: Taste, ids: string[], occasion: Occasion | null): number {
  let pair = 0
  for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) pair += t.pairs.get(pairKey(ids[x], ids[y]))?.weight ?? 0
  let s = clamp(pair * 0.35, -3, 2)
  for (const id of ids) s += clamp(t.item.get(id) ?? 0, -1.2, 0.9) * 0.5
  if (occasion) {
    let o = 0
    for (const id of ids) o += t.occasion.get(`${id}|${occasion}`) ?? 0
    s += clamp(o * 0.25, 0, 1.2)
  }
  return s
}

/** The strongest pair inside a combination (for an explanation), if any has been worn together at least twice. */
export function bestPair(t: Taste, ids: string[]): PairStat | null {
  let best: PairStat | null = null
  for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) {
    const p = t.pairs.get(pairKey(ids[x], ids[y]))
    if (p && p.n >= 2 && p.weight > 0 && (!best || p.weight > best.weight)) best = p
  }
  return best
}

/** Most loved pairs overall, for the insights page. */
export function topPairs(t: Taste, limit = 5): PairStat[] {
  return [...t.pairs.values()].filter(p => p.n >= 2 && p.weight > 0).sort((a, b) => b.weight - a.weight || b.n - a.n).slice(0, limit)
}

/** Every saved look counts as a combination you like: the stylist learns from looks instead of a diary. */
export function learnTasteFromLooks(outfits: Outfit[]): Taste {
  return learnTaste(outfits.filter(o => o.deletedAt === null).map(o => ({
    date: o.createdAt.slice(0, 10), itemIds: o.itemIds, entry: { rating: 'love', occasion: o.occasion } as DayRecord['entry'],
  })))
}
