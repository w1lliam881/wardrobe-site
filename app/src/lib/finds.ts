import { guessFromText } from './vinted'
import type { BoardPin, Category, Item, RadarItem } from './types'

/** A Vinted search the app suggests or builds from what you typed. Opening it is up to you. */
export interface Search {
  id: string
  title: string
  why: string
  text: string
  priceTo: number | null
  size: string | null
  url: string
}

/** The word people actually type on Vinted for each category. */
const TERM: Record<Category, string> = {
  'Överdelar': 't-shirt', 'Tröjor': 'tröja', 'Skjortor': 'skjorta', 'Jackor': 'jacka', 'Byxor': 'byxor',
  'Jeans': 'jeans', 'Shorts': 'shorts', 'Skor': 'boots', 'Accessoarer': 'mössa',
}
const TOPS: Category[] = ['Överdelar', 'Tröjor', 'Skjortor', 'Jackor']
const lc = (s: string) => s.toLocaleLowerCase('sv-SE')
const live = <T extends { deletedAt: string | null }>(xs: T[]) => xs.filter(x => x.deletedAt === null)

export function vintedSearchUrl(text: string, priceTo: number | null = null): string {
  const q = new URLSearchParams({ search_text: text.trim(), order: 'newest_first' })
  if (priceTo && priceTo > 0) { q.set('price_to', String(Math.round(priceTo))); q.set('currency', 'SEK') }
  return `https://www.vinted.se/catalog?${q.toString()}`
}

function top<T>(xs: T[], n = 3): [T, number][] {
  const m = new Map<T, number>()
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n)
}

/** Your usual size for a category: the most common size among what you own there (tops share one size). */
export function usualSize(items: Item[], category: Category): string | null {
  const group = TOPS.includes(category) ? TOPS : [category]
  const sizes = live(items).filter(i => group.includes(i.category) && i.size.trim()).map(i => i.size.trim())
  return top(sizes, 1)[0]?.[0] ?? null
}

/** Jeans on Vinted are titled by waist, so a waist size goes into the search text itself. */
const waist = (size: string | null) => size?.match(/W\s?(\d{2})/i)?.[1] ?? (size && /^\d{2}$/.test(size) ? size : null)

function make(id: string, title: string, why: string, text: string, priceTo: number | null, size: string | null): Search {
  const clean = text.replace(/\s+/g, ' ').trim()
  return { id, title, why, text: clean, priceTo, size, url: vintedSearchUrl(clean, priceTo) }
}

/** Searches built from the wardrobe, the board and the radar: gaps, favourite brands, colours and tags you keep coming back to. */
export function suggestSearches({ items: allItems, pins: allPins, radar: allRadar, budgetLeft = null }: {
  items: Item[]; pins: BoardPin[]; radar: RadarItem[]; budgetLeft?: number | null
}): Search[] {
  const items = live(allItems), pins = live(allPins), radar = live(allRadar)
  const priceTo = budgetLeft && budgetLeft > 0 ? budgetLeft : null
  const owned = new Set(items.map(i => i.category))
  const neutral = top(items.flatMap(i => i.colors.slice(0, 1)).filter(c => ['Svart', 'Marin', 'Brun', 'Beige', 'Grå'].includes(c)), 1)[0]?.[0]
  const out: Search[] = []
  const withSize = (cat: Category, text: string) => {
    const size = usualSize(items, cat)
    const w = cat === 'Jeans' ? waist(size) : null
    return { text: w ? `${text} W${w}` : text, size }
  }

  // 1. Gaps
  const gaps: [Category, string][] = [['Jackor', 'Du har ingen jacka – ett ytterlager gör mest för garderoben.'], ['Skor', 'Inga skor registrerade.'],
    ['Tröjor', 'Ingen tröja att ta på när det blir kallt.'], ['Jeans', 'Inga jeans i garderoben.'], ['Skjortor', 'Ingen skjorta att klä upp med.']]
  for (const [cat, why] of gaps) {
    if (owned.has(cat) || items.length < 3) continue
    const { text, size } = withSize(cat, `${neutral ? lc(neutral) + ' ' : ''}${TERM[cat]}`)
    out.push(make(`gap-${cat}`, `${cat} som saknas`, why, text, priceTo, size))
  }

  // 2. Brands you already own and like
  for (const [brand, n] of top(items.map(i => i.brand.trim()).filter(b => b && !/okänt|second hand/i.test(b)), 3)) {
    if (n < 2) continue
    const cat = top(items.filter(i => i.brand.trim() === brand).map(i => i.category), 1)[0][0]
    const { text, size } = withSize(cat, `${brand} ${TERM[cat]}`)
    out.push(make(`brand-${brand}`, `Mer ${brand}`, `Du har ${n} plagg från ${brand} – samma passform är lätt att köpa begagnat.`, text, priceTo, size))
  }

  // 3. Colours on the board that the wardrobe lacks
  const wardrobeColors = items.flatMap(i => i.colors)
  for (const [color, n] of top(pins.flatMap(p => p.palette), 4)) {
    const have = wardrobeColors.filter(c => c === color).length
    if (n < 2 || have > 1) continue
    const cat: Category = owned.has('Tröjor') && !owned.has('Skjortor') ? 'Skjortor' : 'Tröjor'
    const { text, size } = withSize(cat, `${lc(color)} ${TERM[cat]}`)
    out.push(make(`color-${color}`, `${color} från ditt board`, `${color} återkommer ${n} gånger på ditt board, men du har ${have ? 'bara ett plagg' : 'inget plagg'} i den färgen.`, text, priceTo, size))
  }

  // 4. Style words you tag things with
  const tags = top([...pins.flatMap(p => p.tags), ...items.flatMap(i => i.tags)].map(lc).filter(t => t.length > 2 && !/^(höst|vinter|vår|sommar|regler)$/.test(t)), 2)
  for (const [tag, n] of tags) {
    if (n < 2) continue
    const cat: Category = owned.has('Jackor') ? 'Skjortor' : 'Jackor'
    const { text, size } = withSize(cat, `${tag} ${TERM[cat]}`)
    out.push(make(`tag-${tag}`, `Mer #${tag}`, `#${tag} är ett ord du använder ${n} gånger om din stil.`, text, priceTo, size))
  }

  // 5. What you keep looking at on the radar
  const watching = radar.filter(r => r.status === 'watching' || r.status === 'bought')
  const rc = top(watching.map(r => r.category), 1)[0]
  if (rc && rc[1] >= 2) {
    const color = top(watching.filter(r => r.category === rc[0]).flatMap(r => r.colors.slice(0, 1)), 1)[0]?.[0]
    const { text, size } = withSize(rc[0], `${color ? lc(color) + ' ' : ''}${TERM[rc[0]]}`)
    out.push(make(`radar-${rc[0]}`, `Fler ${lc(rc[0])} som de du spanar på`, `${rc[1]} av sakerna på din radar är ${lc(rc[0])}.`, text, priceTo, size))
  }

  const seen = new Set<string>()
  return out.filter(s => !seen.has(lc(s.text)) && seen.add(lc(s.text))).slice(0, 8)
}

const ROOTS: [string[], Category][] = [
  [['jeans', 'denim'], 'Jeans'], [['jacka', 'rock', 'kavaj', 'parka', 'blazer', 'väst'], 'Jackor'], [['skjorta', 'overshirt'], 'Skjortor'],
  [['tröja', 'stickat', 'cardigan', 'hoodie', 'sweat'], 'Tröjor'], [['t-shirt', 'linne', 'piké'], 'Överdelar'], [['byxa', 'byxor', 'chinos'], 'Byxor'],
  [['shorts'], 'Shorts'], [['boots', 'skor', 'sneakers', 'kängor', 'loafers'], 'Skor'], [['mössa', 'keps', 'halsduk', 'bälte', 'väska'], 'Accessoarer'],
]
/** Finds the category inside compound words too; the root nearest the end wins ("jeansskjorta" is a shirt). */
export function categoryIn(text: string): Category | null {
  for (const w of lc(text).split(/[\s,.!?]+/)) {
    let best: [number, Category] | null = null
    for (const [roots, cat] of ROOTS) for (const r of roots) {
      const i = w.lastIndexOf(r)
      if (i >= 0 && (!best || i > best[0])) best = [i, cat]
    }
    if (best) return best[1]
  }
  return null
}

const STOP = /\b(jag|vill|ha|har|letar|söker|efter|hitta|en|ett|nån|någon|något|några|som|till|för|med|i|och|gärna|typ|helst|kan|du|åt|mig)\b/gi

/** Turns a wish like "brun mockajacka till våren, max 800 kr" into a Vinted search: price cap, size and the words that matter. */
export function searchFromWish(wish: string, items: Item[], knownBrands: string[] = []): Search | null {
  let text = wish.trim()
  if (!text) return null
  let priceTo: number | null = null
  const price = text.match(/(?:max|under|högst|upp till|<)\s*(\d[\d\s]*)\s*(?:kr|kronor|:-|sek)?/i) ?? text.match(/(\d[\d\s]*)\s*(?:kr|kronor|:-|sek)\b/i)
  if (price) { priceTo = Number(price[1].replace(/\s/g, '')) || null; text = text.replace(price[0], ' ') }
  let size: string | null = null
  const sz = text.match(/\b(?:stl|storlek|str|size)\.?\s*([a-z0-9/]+)\b/i) ?? text.match(/\b(W\d{2}(?:\s?L\d{2})?)\b/i)
  if (sz) { size = sz[1].toUpperCase(); text = text.replace(sz[0], sz[0].toUpperCase().startsWith('W') ? sz[1].toUpperCase() : ' ') }
  const guess = guessFromText(wish, knownBrands)
  guess.category ??= categoryIn(wish)
  if (!size && guess.category) size = usualSize(items, guess.category)
  text = text.replace(/[,.!?]/g, ' ').replace(STOP, ' ').replace(/\s+/g, ' ').trim()
  if (guess.category === 'Jeans' && size && !/W\d{2}/i.test(text)) { const w = waist(size); if (w) text += ` W${w}` }
  if (!text) return null
  const bits = [guess.category, guess.colors[0], guess.brand && guess.brand !== guess.model ? guess.brand : null, priceTo ? `max ${priceTo} kr` : null, size ? `storlek ${size}` : null].filter(Boolean)
  return make('wish', `”${wish.trim()}”`, bits.length ? `Söker efter: ${text}. Uppfattat som ${bits.join(', ')}.` : `Söker efter: ${text}.`, text, priceTo, size)
}
