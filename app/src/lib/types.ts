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
  { name: 'Marin', hex: '#2b3550' },
  { name: 'Blå', hex: '#4a6a93' },
  { name: 'Grön', hex: '#5a6b48' },
  { name: 'Brun', hex: '#7a5537' },
  { name: 'Beige', hex: '#cdb894' },
  { name: 'Röd', hex: '#a3412f' },
  { name: 'Gul', hex: '#d0a43c' },
] as const

interface Syncable {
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
  'Överdelar': { tag: '#efd27f', deep: '#b8891f' },
  'Tröjor': { tag: '#b9c79c', deep: '#5f7346' },
  'Skjortor': { tag: '#b8d0e3', deep: '#41698f' },
  'Jackor': { tag: '#e6aa6c', deep: '#a65a1f' },
  'Byxor': { tag: '#e8b4a6', deep: '#a8564a' },
  'Jeans': { tag: '#9fb4dc', deep: '#334f8c' },
  'Shorts': { tag: '#f0e08a', deep: '#a08a14' },
  'Skor': { tag: '#d99780', deep: '#8f3f27' },
  'Accessoarer': { tag: '#cbb7dc', deep: '#6a4f8a' },
}
