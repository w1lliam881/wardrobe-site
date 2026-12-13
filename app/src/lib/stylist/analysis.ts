import { NEUTRALS, lastWornMap } from './engine'
import { costPerWear } from '../wardrobe'
import { formatSEK } from '../format'
import type { Category, Item, WearLog } from '../types'

export type InsightKind = 'missing' | 'season' | 'sleeping' | 'duplicate' | 'palette' | 'cpw' | 'favorite'

export interface Insight {
  kind: InsightKind
  title: string
  body: string
  itemIds: string[]
}

const has = (items: Item[], cats: Category[]) => items.some(i => cats.includes(i.category))
const lc = (s: string) => s.toLocaleLowerCase('sv-SE')
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a.slice(0, 10))) / 86400000)

/** With `looks` (item id → number of saved looks), use of an item is measured by the looks it is in rather than by logged wears. */
export function analyzeWardrobe({ items: all, wearLogs, today, looks }: { items: Item[]; wearLogs: WearLog[]; today: string; looks?: Record<string, number> }): Insight[] {
  const items = all.filter(i => i.deletedAt === null)
  if (items.length === 0) return []
  const out: Insight[] = []
  const tops: Category[] = ['Överdelar', 'Tröjor', 'Skjortor']
  const bottoms: Category[] = ['Byxor', 'Jeans', 'Shorts']

  if (!has(items, tops)) out.push({ kind: 'missing', title: 'Inga överdelar', body: 'Utan t-shirt, tröja eller skjorta går det inte att sätta ihop en outfit.', itemIds: [] })
  if (!has(items, bottoms)) out.push({ kind: 'missing', title: 'Ingen underdel', body: 'Byxor, jeans eller shorts saknas – motorn behöver minst en för att föreslå outfits.', itemIds: [] })
  if (!has(items, ['Skor'])) out.push({ kind: 'missing', title: 'Inga skor registrerade', body: 'Lägg till dina skor så blir förslagen kompletta.', itemIds: [] })
  if (items.length >= 4 && !has(items, ['Jackor'])) out.push({ kind: 'missing', title: 'Ingen jacka', body: 'Ett ytterlager gör det lättare att klä sig efter vädret.', itemIds: [] })

  if (!has(items, ['Jackor', 'Tröjor'])) out.push({ kind: 'season', title: 'Tunt inför vintern', body: 'Det finns varken tröja eller jacka – kalla dagar blir svåra.', itemIds: [] })
  if (!has(items, ['Shorts', 'Överdelar'])) out.push({ kind: 'season', title: 'Lite för sommaren', body: 'Inga t-shirts eller shorts för varma dagar.', itemIds: [] })

  if (looks) {
    const unused = items.filter(i => !looks[i.id])
    if (Object.keys(looks).length && unused.length) out.push({
      kind: 'sleeping', title: unused.length === 1 ? 'Ett plagg utan look' : `${unused.length} plagg utan look`,
      body: 'De är inte med i någon sparad look. Prova dem i en ny look – eller fundera på att sälja dem vidare.', itemIds: unused.map(i => i.id),
    })
  } else {
    const last = lastWornMap(wearLogs)
    const sleeping = items.filter(i => {
      const d = last.get(i.id)
      return d ? days(d, today) >= 90 : days(i.createdAt, today) >= 30
    })
    if (sleeping.length) out.push({
      kind: 'sleeping', title: sleeping.length === 1 ? 'Ett sovande plagg' : `${sleeping.length} sovande plagg`,
      body: 'Inte burna på länge. Ge dem en chans – eller fundera på att sälja dem vidare.', itemIds: sleeping.map(i => i.id),
    })
  }

  const groups = new Map<string, Item[]>()
  for (const i of items) {
    if (i.category === 'Accessoarer') continue
    const k = `${i.category}|${i.colors[0] ?? '–'}`
    groups.set(k, [...(groups.get(k) ?? []), i])
  }
  for (const [k, g] of groups) if (g.length >= 2) {
    const [cat, color] = k.split('|')
    out.push({ kind: 'duplicate', title: `${g.length} × ${lc(color)} ${lc(cat)}`, body: 'Snarlika plagg. Behöver du fler, eller räcker det du har?', itemIds: g.map(i => i.id) })
  }

  const accents = items.filter(i => i.colors[0] && !NEUTRALS.has(i.colors[0]))
  if (accents.length === 0) out.push({ kind: 'palette', title: 'Helt neutral garderob', body: 'Allt går ihop – men en accentfärg (grönt, blått, rött) skulle kunna lyfta looken.', itemIds: [] })
  else if (accents.length / items.length > 0.5) out.push({ kind: 'palette', title: 'Mycket färg', body: 'Fler än hälften av plaggen är färgstarka. Neutrala basplagg gör dem lättare att kombinera.', itemIds: accents.map(i => i.id) })

  if (looks) {
    const fav = items.map(i => ({ i, n: looks[i.id] ?? 0 })).sort((a, b) => b.n - a.n)[0]
    if (fav && fav.n >= 3) out.push({ kind: 'favorite', title: `Arbetshästen: ${fav.i.model}`, body: `Med i ${fav.n} av dina looks. Ett tecken på vad du faktiskt gillar att ha på dig.`, itemIds: [fav.i.id] })
    return out
  }
  const counts = new Map<string, number>()
  for (const l of wearLogs) if (!l.deletedAt) counts.set(l.itemId, (counts.get(l.itemId) ?? 0) + 1)
  const cpw = items.map(i => ({ i, v: costPerWear(i, counts.get(i.id) ?? 0) })).filter(x => x.v !== null).sort((a, b) => b.v! - a.v!)[0]
  if (cpw && cpw.v! >= 200) out.push({ kind: 'cpw', title: `Dyrast per användning: ${cpw.i.model}`, body: `${formatSEK(cpw.v)} per gång hittills. Använd den oftare så sjunker det.`, itemIds: [cpw.i.id] })

  const fav = items.map(i => ({ i, n: counts.get(i.id) ?? 0 })).sort((a, b) => b.n - a.n)[0]
  if (fav && fav.n >= 5) out.push({ kind: 'favorite', title: `Arbetshästen: ${fav.i.model}`, body: `Buren ${fav.n} gånger. Ett tecken på vad du faktiskt gillar att ha på dig.`, itemIds: [fav.i.id] })

  return out
}
