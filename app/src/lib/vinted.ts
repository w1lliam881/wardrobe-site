import { CATEGORIES, CONDITIONS, type Category, type Condition } from './types'

export interface VintedLink { url: string; id: string; slugText: string; host: string }

const HOST = /^(?:www\.)?vinted\.(?:se|com|fr|de|nl|be|es|it|pl|cz|lt|lu|at|dk|fi|pt|sk|hu|ro|co\.uk|ie|gr|hr)$/

/** Finds a Vinted item link in pasted text (the Vinted app shares "text + link"). */
export function parseVintedLink(input: string): VintedLink | null {
  const m = input.match(/https?:\/\/[^\s"'<>]+/)
  const raw = m ? m[0] : input.trim()
  let u: URL
  try { u = new URL(raw.startsWith('http') ? raw : `https://${raw}`) } catch { return null }
  if (!HOST.test(u.hostname)) return null
  const p = u.pathname.match(/\/items\/(\d+)(?:-([^/?#]*))?/)
  if (!p) return null
  const slugText = decodeURIComponent(p[2] ?? '').replace(/-/g, ' ').trim()
  return { url: `https://${u.hostname}/items/${p[1]}${p[2] ? `-${p[2]}` : ''}`, id: p[1], slugText, host: u.hostname }
}

const CATEGORY_WORDS: [Category, string[]][] = [
  ['Jeans', ['jeans', 'denim']],
  ['Shorts', ['shorts']],
  ['Jackor', ['jacka', 'jacket', 'rock', 'coat', 'parka', 'kappa', 'blazer', 'kavaj', 'väst', 'vest', 'anorak', 'bomber', 'trenchcoat', 'dunjacka', 'puffer']],
  ['Skjortor', ['skjorta', 'shirt', 'overshirt', 'flanell', 'flannel', 'oxford']],
  ['Tröjor', ['tröja', 'trøje', 'sweater', 'stickad', 'knit', 'hoodie', 'huvtröja', 'sweatshirt', 'college', 'collegetröja', 'cardigan', 'kofta', 'pullover', 'jumper', 'zip']],
  ['Överdelar', ['t-shirt', 'tshirt', 'tee', 'linne', 'topp', 'top', 'polo', 'piké', 'tanktop']],
  ['Byxor', ['byxor', 'byxa', 'chinos', 'chino', 'trousers', 'pants', 'cargo', 'kostymbyxor', 'mjukisbyxor', 'joggers']],
  ['Skor', ['skor', 'sko', 'boots', 'kängor', 'känga', 'sneakers', 'sneaker', 'loafers', 'shoes', 'stövlar', 'sandaler', 'derby', 'chelsea']],
  ['Accessoarer', ['mössa', 'keps', 'halsduk', 'väska', 'bälte', 'cap', 'beanie', 'scarf', 'bag', 'belt', 'handskar', 'gloves', 'solglasögon', 'klocka', 'watch', 'ryggsäck', 'backpack', 'tote']],
]
const COLOR_WORDS: [string, string[]][] = [
  ['Svart', ['svart', 'black', 'sort', 'schwarz', 'noir']],
  ['Vit', ['vit', 'white', 'hvid', 'weiß', 'blanc', 'offwhite', 'ecru']],
  ['Grå', ['grå', 'grey', 'gray', 'grau', 'gris', 'melange', 'antracit', 'charcoal']],
  ['Marin', ['marin', 'marinblå', 'navy', 'mörkblå']],
  ['Blå', ['blå', 'blue', 'indigo', 'ljusblå', 'blau', 'bleu']],
  ['Grön', ['grön', 'green', 'olive', 'oliv', 'khaki green', 'grøn', 'grün', 'vert']],
  ['Brun', ['brun', 'brown', 'choklad', 'cognac', 'tobak', 'rust', 'rost', 'braun']],
  ['Beige', ['beige', 'sand', 'khaki', 'creme', 'cream', 'kräm', 'camel', 'stone', 'natur']],
  ['Röd', ['röd', 'red', 'burgundy', 'vinröd', 'bordeaux', 'rød', 'rot', 'rouge']],
  ['Gul', ['gul', 'yellow', 'senap', 'mustard', 'ockra', 'gelb', 'jaune']],
]
const BRANDS = ['Nudie Jeans', 'Nudie', "Levi's", 'Levis', 'Acne Studios', 'Acne', 'Our Legacy', 'Filippa K', 'Carhartt', 'Dickies', 'Arket', 'COS', 'Uniqlo',
  'Ralph Lauren', 'Polo Ralph Lauren', 'Tommy Hilfiger', 'Stone Island', 'Patagonia', 'Red Wing', 'Dr. Martens', 'Dr Martens', 'Wrangler', 'Lee', 'Fjällräven',
  'Norse Projects', 'Stutterheim', 'Sandqvist', 'Tiger of Sweden', 'J.Lindeberg', 'Morris', 'Gant', 'Lacoste', 'Barbour', 'Edwin', 'A.P.C.', 'Wood Wood',
  'Champion', 'Nike', 'Adidas', 'New Balance', 'Vans', 'Converse', 'Birkenstock', 'Clarks', 'Diemme', 'Sebago', 'Weekday', 'H&M', 'Zara', 'Massimo Dutti',
  'Mango', 'Jack & Jones', 'Selected Homme', 'Samsøe Samsøe', 'Samsoe Samsoe', 'Norrøna', 'Haglöfs', 'The North Face', 'Arc\'teryx', 'Hope', 'Sunflower', 'Rains']

const norm = (s: string) => s.toLocaleLowerCase('sv-SE').replace(/[’'´`]/g, '').replace(/[^\p{L}\p{N}&.+-]+/gu, ' ').trim()
const hasWord = (text: string, w: string) => new RegExp(`(^|\\s)${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|ar|er|or|na)?(\\s|$)`, 'u').test(text)

export interface Guess { brand: string; model: string; category: Category | null; colors: string[]; condition: Condition | null }

/** Best guesses from a listing title or link text (works offline). Known wardrobe brands are matched first. */
export function guessFromText(text: string, knownBrands: string[] = []): Guess {
  const t = ` ${norm(text)} `
  const brand = [...new Set([...knownBrands, ...BRANDS])].sort((a, b) => b.length - a.length).find(b => b && t.includes(` ${norm(b)} `)) ?? ''
  const category = CATEGORY_WORDS.find(([, ws]) => ws.some(w => hasWord(t.trim(), norm(w))))?.[0] ?? null
  const colors = COLOR_WORDS.filter(([, ws]) => ws.some(w => hasWord(t.trim(), norm(w)))).map(([c]) => c)
  let model = text.trim()
  if (brand) model = model.replace(new RegExp(brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim()
  model = model.replace(/\s+/g, ' ').replace(/^[-–|,\s]+|[-–|,\s]+$/g, '')
  if (model) model = model[0].toLocaleUpperCase('sv-SE') + model.slice(1)
  return { brand, model, category, colors, condition: conditionFrom(text) }
}

/** Maps Vinted's condition labels (several languages) onto the wardrobe's four. */
export function conditionFrom(s: string | null | undefined): Condition | null {
  if (!s) return null
  const t = norm(s)
  if (/(ny med|new with|neu mit|neuf avec|med prislapp|with tags)/.test(t)) return 'Ny'
  if (/(ny utan|new without|neu ohne|neuf sans|^ny$|^new$|brand new)/.test(t)) return 'Ny'
  if (/(mycket bra|very good|sehr gut|très bon)/.test(t)) return 'Mycket bra'
  if (/(tillfredsställande|satisfactory|okej|zufriedenstellend|satisfaisant|sliten|worn)/.test(t)) return 'Sliten'
  if (/(^bra$|\bbra\b|good|gut|bon état)/.test(t)) return 'Bra'
  return null
}

export const isCategory = (c: string): c is Category => (CATEGORIES as readonly string[]).includes(c)
export const isCondition = (c: string): c is Condition => (CONDITIONS as readonly string[]).includes(c)

/** What the server function returns for a listing (every field optional: Vinted pages vary). */
export interface ListingData {
  ok: boolean
  reason?: string
  title?: string
  brand?: string
  price?: number | null
  currency?: string
  buyerFee?: number | null
  shipping?: number | null
  totalPrice?: number | null
  category?: string
  size?: string
  condition?: string
  color?: string
  description?: string
  images?: string[]
}
