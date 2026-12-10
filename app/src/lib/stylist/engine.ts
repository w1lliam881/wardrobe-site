import { slotOf } from '../outfits'
import { bestPair, tasteScore, type Taste } from './taste'
import type { Category, Item, Occasion, Outfit, Season, WearLog } from '../types'

export const NEUTRALS = new Set(['Svart', 'Vit', 'Grå', 'Marin', 'Beige', 'Brun'])
const GOOD_ACCENTS = new Set(['Blå|Grön', 'Blå|Röd', 'Blå|Gul', 'Grön|Gul'])
const CLASH_ACCENTS = new Set(['Grön|Röd', 'Gul|Röd'])

export function colorPairScore(a: string, b: string): number {
  if (NEUTRALS.has(a) || NEUTRALS.has(b)) return 1
  if (a === b) return 0.7
  const key = [a, b].sort().join('|')
  if (GOOD_ACCENTS.has(key)) return 0.85
  if (CLASH_ACCENTS.has(key)) return 0.2
  return 0.5
}

export function currentSeason(isoDate: string): Season {
  const m = Number(isoDate.slice(5, 7))
  return m >= 3 && m <= 5 ? 'Vår' : m >= 6 && m <= 8 ? 'Sommar' : m >= 9 && m <= 11 ? 'Höst' : 'Vinter'
}

type Fit = Partial<Record<Category, number>>
const OCCASION_FIT: Record<Occasion, Fit> = {
  Jobb: { Skjortor: 1, Tröjor: 0.5, Överdelar: -0.5, Byxor: 0.8, Jackor: 0.3, Shorts: -3 },
  Fest: { Skjortor: 1, Tröjor: 0.2, Överdelar: -0.3, Byxor: 0.5, Jeans: 0.2, Shorts: -2 },
  Dejt: { Skjortor: 0.8, Tröjor: 0.5, Byxor: 0.4, Jeans: 0.5, Shorts: -1 },
  Vardag: { Överdelar: 0.5, Tröjor: 0.5, Jeans: 0.5 },
  Helg: { Överdelar: 0.6, Tröjor: 0.5, Jeans: 0.5, Skjortor: -0.2 },
  Resa: { Överdelar: 0.4, Tröjor: 0.5, Jeans: 0.4, Byxor: 0.3 },
}
const SEASON_FIT: Record<Season, Fit> = {
  Sommar: { Shorts: 1.5, Överdelar: 0.8, Tröjor: -1, Jackor: -1.5, Accessoarer: -2, Byxor: 0.2 },
  Vinter: { Shorts: -3, Tröjor: 0.8, Jackor: 1, Accessoarer: 0.6, Överdelar: -0.3 },
  Höst: { Shorts: -1.5, Tröjor: 0.5, Jackor: 0.6, Accessoarer: 0.2 },
  Vår: { Shorts: -0.5, Jackor: 0.2, Skjortor: 0.3 },
}
const NEUTER: Record<string, string> = { Röd: 'Rött', Blå: 'Blått', Grön: 'Grönt', Gul: 'Gult' }
const OPPOSITE: Record<Season, Season> = { Sommar: 'Vinter', Vinter: 'Sommar', Vår: 'Höst', Höst: 'Vår' }
const MISSING_OUTER: Record<Season, number> = { Vinter: -1.5, Höst: -0.5, Vår: 0, Sommar: 0 }
const FORMAL: Occasion[] = ['Jobb', 'Fest', 'Dejt']

export interface EngineInput {
  items: Item[]
  wearLogs: WearLog[]
  outfits: Outfit[]
  occasion: Occasion | null
  season: Season | null
  today: string
  seed?: number
  mustInclude?: string
  limit?: number
  /** Learned from the outfit diary; optional. */
  taste?: Taste
}

export interface Suggestion {
  itemIds: string[]
  score: number
  harmony: number
  reasons: string[]
  savedAs: string | null
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return ((h >>> 0) % 10000) / 10000
}

export function lastWornMap(wearLogs: WearLog[]): Map<string, string> {
  const m = new Map<string, string>()
  for (const l of wearLogs) if (!l.deletedAt && (!m.has(l.itemId) || m.get(l.itemId)! < l.date)) m.set(l.itemId, l.date)
  return m
}

const primary = (i: Item) => i.colors[0] ?? 'Grå'
const lc = (s: string) => s.toLocaleLowerCase('sv-SE')

function harmonyOf(combo: Item[]): number {
  if (combo.length < 2) return 1
  let sum = 0, n = 0
  for (let a = 0; a < combo.length; a++)
    for (let b = a + 1; b < combo.length; b++) { sum += colorPairScore(primary(combo[a]), primary(combo[b])); n++ }
  return sum / n
}

function combos(items: Item[]): Item[][] {
  const by = { outer: [] as Item[], top: [] as Item[], bottom: [] as Item[], shoes: [] as Item[], acc: [] as Item[] }
  for (const i of items) by[slotOf(i.category)].push(i)
  if (!by.top.length || !by.bottom.length) return []
  const opt = <T,>(xs: T[]) => [null, ...xs]
  const shoes = by.shoes.length ? by.shoes : [null]
  const out: Item[][] = []
  for (const t of by.top) for (const b of by.bottom) for (const s of shoes) for (const o of opt(by.outer)) for (const a of opt(by.acc))
    out.push([o, t, b, s, a].filter((x): x is Item => x !== null))
  return out
}

export function suggestOutfits(input: EngineInput): Suggestion[] {
  const { occasion, season, today, seed, mustInclude, limit = 3 } = input
  const items = input.items.filter(i => i.deletedAt === null)
  const hasOuter = items.some(i => slotOf(i.category) === 'outer')
  const last = lastWornMap(input.wearLogs)
  const saved = input.outfits.filter(o => o.deletedAt === null).map(o => ({ id: o.id, key: [...o.itemIds].sort().join('|') }))
  const days = (i: Item) => { const d = last.get(i.id); return d ? daysBetween(d, today) : null }

  const scored = combos(items)
    .filter(c => !mustInclude || c.some(i => i.id === mustInclude))
    .map(combo => {
      const harmony = harmonyOf(combo)
      let score = harmony * 3
      const accents = combo.filter(i => !NEUTRALS.has(primary(i))).length
      if (accents > 2) score -= (accents - 2) * 0.5
      for (const i of combo) {
        if (occasion) {
          score += (OCCASION_FIT[occasion][i.category] ?? 0) * 0.6
          if (FORMAL.includes(occasion) && i.condition === 'Sliten') score -= 1.5
          if (i.tags.some(t => lc(t) === lc(occasion))) score += 0.3
        }
        if (season) {
          score += SEASON_FIT[season][i.category] ?? 0
          if (i.tags.some(t => lc(t) === lc(season))) score += 0.5
          if (i.tags.some(t => lc(t) === lc(OPPOSITE[season]))) score -= 0.5
        }
        const d = days(i)
        score += (d === null ? 30 : Math.min(d, 30)) / 30 / combo.length
        if (d !== null && d <= 2) score -= 0.5
      }
      if (season && hasOuter && !combo.some(i => slotOf(i.category) === 'outer')) score += MISSING_OUTER[season]
      const key = combo.map(i => i.id).sort().join('|')
      const savedAs = saved.find(s => s.key === key)?.id ?? null
      if (savedAs) score -= 0.3
      if (input.taste) score += tasteScore(input.taste, combo.map(i => i.id), occasion)
      if (seed !== undefined) score += hash(`${seed}:${key}`) * 0.6
      return { combo, score, harmony, savedAs }
    })
    .sort((a, b) => b.score - a.score)

  const chosen: typeof scored = []
  const overlap = (a: Item[], b: Item[]) => a.filter(x => b.includes(x)).length
  for (const c of scored) {
    if (chosen.length >= limit) break
    if (chosen.every(p => overlap(p.combo, c.combo) <= Math.max(1, Math.floor(Math.min(p.combo.length, c.combo.length) / 2)))) chosen.push(c)
  }
  for (const c of scored) { if (chosen.length >= limit) break; if (!chosen.includes(c)) chosen.push(c) }

  return chosen.map(({ combo, score, harmony, savedAs }) => ({
    itemIds: combo.map(i => i.id), score, harmony, savedAs,
    reasons: reasonsFor(combo, harmony, occasion, season, days, savedAs, input.taste),
  }))
}

function reasonsFor(combo: Item[], harmony: number, occasion: Occasion | null, season: Season | null, days: (i: Item) => number | null, savedAs: string | null, taste?: Taste): string[] {
  const r: string[] = []
  const pair = taste && bestPair(taste, combo.map(i => i.id))
  if (pair) {
    const name = (id: string) => combo.find(i => i.id === id)?.model ?? ''
    const verdict = pair.love === pair.n ? 'klockrent varje gång' : pair.love > 0 ? `klockrent ${pair.love} av dem` : 'och det har funkat'
    r.push(`${name(pair.a)} + ${name(pair.b)}: burna ihop ${pair.n} gånger, ${verdict}.`)
  }
  const colors = [...new Set(combo.map(primary))]
  if (colors.every(c => NEUTRALS.has(c))) r.push(`Lugn, neutral palett – ${colors.map(lc).join(', ')} går alltid ihop.`)
  else if (harmony >= 0.85) {
    const accent = colors.find(c => !NEUTRALS.has(c))!
    const rest = colors.filter(c => c !== accent).map(lc)
    const list = rest.length > 1 ? `${rest.slice(0, -1).join(', ')} och ${rest.at(-1)}` : rest[0]
    r.push(list ? `${NEUTER[accent] ?? accent} får lysa mot ${list}.` : `Tonsäkert i ${lc(accent)}.`)
  }
  const outer = combo.find(i => slotOf(i.category) === 'outer')
  if (outer && (season === 'Vinter' || season === 'Höst')) r.push(`${outer.model} håller värmen i ${lc(season)}.`)
  if (season === 'Sommar' && combo.some(i => i.category === 'Shorts')) r.push('Shorts för sommarvärmen.')
  const shirt = combo.find(i => i.category === 'Skjortor')
  if (occasion && FORMAL.includes(occasion) && shirt) r.push(`${shirt.model} gör looken redo för ${lc(occasion)}.`)
  const rested = combo.map(i => ({ i, d: days(i) })).sort((a, b) => (b.d ?? 999) - (a.d ?? 999))[0]
  if (rested.d === null) r.push(`${rested.i.model} har aldrig använts – dags att ge den en chans.`)
  else if (rested.d >= 14) r.push(`Du har inte burit ${rested.i.model} på ${rested.d} dagar.`)
  r.push(savedAs ? 'Redan sparad som look i Studion.' : 'Ny kombination – inte sparad ännu.')
  return r.slice(0, 4)
}
