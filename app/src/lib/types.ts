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
  'Överdelar': { tag: '#e2d9c6', deep: '#7d6c4c' },
  'Tröjor': { tag: '#cac8ab', deep: '#5f5e3c' },
  'Skjortor': { tag: '#c9d0d2', deep: '#4b5b66' },
  'Jackor': { tag: '#d8c09f', deep: '#7f5634' },
  'Byxor': { tag: '#d5cfc2', deep: '#665f52' },
  'Jeans': { tag: '#b9c1cd', deep: '#2c3a55' },
  'Shorts': { tag: '#e3d7bc', deep: '#86714a' },
  'Skor': { tag: '#d3b6a2', deep: '#84452f' },
  'Accessoarer': { tag: '#d3c7c3', deep: '#6a5653' },
}
