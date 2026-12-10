import { describe, expect, it } from 'vitest'
import { costPerWear, filterItems, nextCatalogNo, sortItems, summarize } from './wardrobe'
import { formatCatalogNo, formatSEK } from './format'
import { emptyFilters, type Item } from './types'

const base: Item = {
  id: 'x', catalogNo: 1, brand: 'Acme', model: 'Overshirt', category: 'Skjortor', size: 'M',
  colors: ['Grön'], fit: 'Regular', condition: 'Bra', purchasePrice: 1000, resaleValue: 400,
  purchaseDate: null, tags: ['ull'], notes: '', imageId: null,
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', deletedAt: null,
}
const mk = (o: Partial<Item>): Item => ({ ...base, ...o })

describe('filterItems', () => {
  const items = [
    mk({ id: 'a', brand: 'Åhléns', model: 'Övershirt', category: 'Skjortor' }),
    mk({ id: 'b', brand: 'Levi', model: '501', category: 'Jeans', colors: ['Blå'], fit: 'Slim', condition: 'Ny' }),
    mk({ id: 'c', deletedAt: '2026-02-01T00:00:00Z' }),
  ]
  it('excludes deleted items', () => {
    expect(filterItems(items, emptyFilters).map(i => i.id)).toEqual(['a', 'b'])
  })
  it('search is case-insensitive incl. Swedish chars', () => {
    expect(filterItems(items, { ...emptyFilters, query: 'ÖVERSHIRT' }).map(i => i.id)).toEqual(['a'])
    expect(filterItems(items, { ...emptyFilters, query: 'åhl' }).map(i => i.id)).toEqual(['a'])
  })
  it('search matches tags and notes', () => {
    expect(filterItems(items, { ...emptyFilters, query: 'ull' }).map(i => i.id)).toEqual(['a', 'b'])
  })
  it('filters by category, color, fit, condition', () => {
    expect(filterItems(items, { ...emptyFilters, categories: ['Jeans'] }).map(i => i.id)).toEqual(['b'])
    expect(filterItems(items, { ...emptyFilters, colors: ['Blå'] }).map(i => i.id)).toEqual(['b'])
    expect(filterItems(items, { ...emptyFilters, fits: ['Slim'] }).map(i => i.id)).toEqual(['b'])
    expect(filterItems(items, { ...emptyFilters, conditions: ['Bra'] }).map(i => i.id)).toEqual(['a'])
  })
})

describe('sortItems', () => {
  const items = [
    mk({ id: 'a', brand: 'Zeta', purchasePrice: 100, createdAt: '2026-01-01T00:00:00Z' }),
    mk({ id: 'b', brand: 'alfa', purchasePrice: null, createdAt: '2026-03-01T00:00:00Z' }),
    mk({ id: 'c', brand: 'Beta', purchasePrice: 900, createdAt: '2026-02-01T00:00:00Z' }),
  ]
  it('newest first', () => expect(sortItems(items, 'newest', {}).map(i => i.id)).toEqual(['b', 'c', 'a']))
  it('brand alphabetical, case-insensitive', () => expect(sortItems(items, 'brand', {}).map(i => i.id)).toEqual(['b', 'c', 'a']))
  it('price high to low, nulls last', () => expect(sortItems(items, 'price', {}).map(i => i.id)).toEqual(['c', 'a', 'b']))
  it('most worn first', () => expect(sortItems(items, 'mostWorn', { a: 5, c: 2 }).map(i => i.id)).toEqual(['a', 'c', 'b']))
  it('does not mutate input', () => { sortItems(items, 'brand', {}); expect(items[0].id).toBe('a') })
})

describe('summarize', () => {
  it('skips nulls and deleted', () => {
    expect(summarize([
      mk({ purchasePrice: 1000, resaleValue: 400 }),
      mk({ purchasePrice: null, resaleValue: null }),
      mk({ purchasePrice: 5000, resaleValue: 5000, deletedAt: '2026-01-02T00:00:00Z' }),
    ])).toEqual({ count: 2, totalPurchase: 1000, totalResale: 400 })
  })
})

describe('costPerWear', () => {
  it('price / wears', () => expect(costPerWear(mk({ purchasePrice: 1000 }), 4)).toBe(250))
  it('null without price or wears', () => {
    expect(costPerWear(mk({ purchasePrice: null }), 4)).toBeNull()
    expect(costPerWear(mk({ purchasePrice: 1000 }), 0)).toBeNull()
  })
})

describe('nextCatalogNo', () => {
  it('starts at 1', () => expect(nextCatalogNo([])).toBe(1))
  it('never reuses deleted numbers', () => {
    expect(nextCatalogNo([mk({ catalogNo: 3 }), mk({ catalogNo: 7, deletedAt: '2026-01-01T00:00:00Z' })])).toBe(8)
  })
})

describe('format', () => {
  it('formatSEK', () => {
    expect(formatSEK(1299).replace(/\s/g, ' ')).toBe('1 299 kr')
    expect(formatSEK(null)).toBe('–')
  })
  it('formatCatalogNo', () => expect(formatCatalogNo(7)).toBe('No. 007'))
})

import { localDate } from './format'
describe('localDate', () => {
  it('uses local calendar fields', () => expect(localDate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05'))
})
