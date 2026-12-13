export const CATEGORIES = ['Överdelar', 'Tröjor', 'Skjortor', 'Jackor', 'Byxor', 'Jeans', 'Shorts', 'Skor', 'Accessoarer'] as const
export type Category = (typeof CATEGORIES)[number]

export const FITS = ['Slim', 'Regular', 'Relaxed', 'Oversize'] as const
export type Fit = (typeof FITS)[number]

export const CONDITIONS = ['Ny', 'Mycket bra', 'Bra', 'Sliten'] as const
export type Condition = (typeof CONDITIONS)[number]

export const COLORS = [
  { name: 'Svart', hex: '#1f1b16' },
  { name: 'Vit', hex: '#f6f1e7' },
  { name: 'Grå', hex: '#8d8a85' },
  { name: 'Marin', hex: '#2f3747' },
  { name: 'Blå', hex: '#5b6f88' },
  { name: 'Grön', hex: '#61684a' },
  { name: 'Brun', hex: '#7a5537' },
  { name: 'Beige', hex: '#cdb894' },
  { name: 'Röd', hex: '#94503f' },
  { name: 'Gul', hex: '#c2a25a' },
] as const

export interface Syncable {
  id: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface Item extends Syncable {
  catalogNo: number
  brand: string
  model: string
  category: Category
  size: string
  colors: string[]
  fit: Fit | null
  condition: Condition | null
  purchasePrice: number | null
  resaleValue: number | null
  purchaseDate: string | null
  tags: string[]
  notes: string
  imageId: string | null
}

export interface WearLog extends Syncable {
  itemId: string
  date: string
  outfitId?: string | null
  entryId?: string | null
}

export interface StoredImage {
  id: string
  full: Blob
  thumb: Blob
  createdAt: string
}

export interface Filters {
  query: string
  categories: Category[]
  colors: string[]
  fits: Fit[]
  conditions: Condition[]
}

export type SortKey = 'newest' | 'brand' | 'price' | 'mostWorn'

export const emptyFilters: Filters = { query: '', categories: [], colors: [], fits: [], conditions: [] }

/** Vintage-catalogue tag colours per category: [tag colour, deeper accent]. */
export const CATEGORY_COLORS: Record<Category, { tag: string; deep: string }> = {
  'Överdelar': { tag: '#ecebd6', deep: '#77744c' },
  'Tröjor': { tag: '#cae2d1', deep: '#4a8563' },
  'Skjortor': { tag: '#cad5e2', deep: '#4a6685' },
  'Jackor': { tag: '#f2d8c1', deep: '#b8560f' },
  'Byxor': { tag: '#e4e3dc', deep: '#5c5b55' },
  'Jeans': { tag: '#b8c7dc', deep: '#28497e' },
  'Shorts': { tag: '#ede7cc', deep: '#857636' },
  'Skor': { tag: '#e2d4c6', deep: '#77492b' },
  'Accessoarer': { tag: '#d3e2d9', deep: '#004a2b' },
}

export const OCCASIONS = ['Vardag', 'Jobb', 'Helg', 'Fest', 'Dejt', 'Resa'] as const
export type Occasion = (typeof OCCASIONS)[number]

export const SEASONS = ['Vår', 'Sommar', 'Höst', 'Vinter'] as const
export type Season = (typeof SEASONS)[number]

export interface Outfit {
  id: string
  name: string
  itemIds: string[]
  occasion: Occasion | null
  seasons: Season[]
  notes: string
  /** Optional photo of the look being worn. */
  photoId?: string | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export type Slot = 'outer' | 'top' | 'bottom' | 'shoes' | 'acc'

export const RATINGS = [
  { key: 'love', label: 'Klockren', short: 'Klockren' },
  { key: 'ok', label: 'Helt okej', short: 'Okej' },
  { key: 'meh', label: 'Inte igen', short: 'Inte igen' },
] as const
export type Rating = (typeof RATINGS)[number]['key']

/** One day in the outfit diary: what was worn, how it felt, an optional mirror photo. */
export interface DiaryEntry extends Syncable {
  date: string
  itemIds: string[]
  photoId: string | null
  rating: Rating | null
  occasion: Occasion | null
  note: string
  outfitId: string | null
}

export const RADAR_STATUS = ['watching', 'bought', 'dropped'] as const
export type RadarStatus = (typeof RADAR_STATUS)[number]

/** A possible purchase being considered. */
export interface RadarItem extends Syncable {
  brand: string
  model: string
  category: Category
  colors: string[]
  price: number | null
  url: string
  imageId: string | null
  notes: string
  status: RadarStatus
  /** Second-hand listing details (older records lack these). */
  size?: string
  condition?: Condition | null
  source?: 'vinted' | null
  /** Fees and shipping on top of the price (Vinted buyer protection + shipping). */
  extraCost?: number | null
}

export type PinKind = 'image' | 'note' | 'palette'

/** Inspiration on the board. */
export interface BoardPin extends Syncable {
  kind: PinKind
  imageId: string | null
  text: string
  palette: string[]
  tags: string[]
}
