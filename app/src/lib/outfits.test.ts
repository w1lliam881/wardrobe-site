import { describe, expect, it } from 'vitest'
import { filterOutfits, liveItemsOf, outfitValue, slotOf, slotItems, toggleItem } from './outfits'
import type { Item, Outfit } from './types'

const item = (id: string, category: Item['category'], price: number | null = 100, deletedAt: string | null = null): Item => ({
  id, catalogNo: 1, brand: 'B', model: id, category, size: 'M', colors: [], fit: null, condition: null,
  purchasePrice: price, resaleValue: null, purchaseDate: null, tags: [], notes: '', imageId: null,
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', deletedAt,
})
const outfit = (o: Partial<Outfit>): Outfit => ({
  id: 'o', name: 'Look', itemIds: [], occasion: null, seasons: [], notes: '',
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', deletedAt: null, ...o,
})

describe('slotOf', () => {
  it('maps categories to collage slots', () => {
    expect(slotOf('Jackor')).toBe('outer')
    expect(slotOf('Tröjor')).toBe('top')
    expect(slotOf('Skjortor')).toBe('top')
    expect(slotOf('Överdelar')).toBe('top')
    expect(slotOf('Jeans')).toBe('bottom')
    expect(slotOf('Shorts')).toBe('bottom')
    expect(slotOf('Skor')).toBe('shoes')
    expect(slotOf('Accessoarer')).toBe('acc')
  })
})

describe('slotItems', () => {
  it('groups items by slot keeping order', () => {
    const r = slotItems([item('t1', 'Överdelar'), item('j', 'Jeans'), item('t2', 'Tröjor')])
    expect(r.top.map(i => i.id)).toEqual(['t1', 't2'])
    expect(r.bottom.map(i => i.id)).toEqual(['j'])
    expect(r.shoes).toEqual([])
  })
})

describe('liveItemsOf', () => {
  it('returns items in outfit order, skipping deleted and missing ones', () => {
    const items = [item('a', 'Jeans'), item('b', 'Skor', 100, '2026-02-01T00:00:00Z'), item('c', 'Jackor')]
    expect(liveItemsOf(outfit({ itemIds: ['c', 'b', 'x', 'a'] }), items).map(i => i.id)).toEqual(['c', 'a'])
  })
})

describe('outfitValue', () => {
  it('sums live item prices, ignoring nulls', () => {
    const items = [item('a', 'Jeans', 1000), item('b', 'Skor', null), item('c', 'Jackor', 500, '2026-02-01T00:00:00Z')]
    expect(outfitValue(outfit({ itemIds: ['a', 'b', 'c'] }), items)).toBe(1000)
  })
})

describe('filterOutfits', () => {
  const list = [
    outfit({ id: '1', occasion: 'Jobb', seasons: ['Höst', 'Vinter'] }),
    outfit({ id: '2', occasion: 'Fest', seasons: [] }),
    outfit({ id: '3', occasion: 'Jobb', seasons: ['Sommar'], deletedAt: '2026-02-01T00:00:00Z' }),
  ]
  it('excludes deleted', () => expect(filterOutfits(list, null, null).map(o => o.id)).toEqual(['1', '2']))
  it('filters by occasion', () => expect(filterOutfits(list, 'Jobb', null).map(o => o.id)).toEqual(['1']))
  it('filters by season; outfits without seasons count as all-year', () =>
    expect(filterOutfits(list, null, 'Vinter').map(o => o.id)).toEqual(['1', '2']))
})

describe('toggleItem', () => {
  it('adds and removes ids immutably', () => {
    const a = ['x']
    expect(toggleItem(a, 'y')).toEqual(['x', 'y'])
    expect(toggleItem(a, 'x')).toEqual([])
    expect(a).toEqual(['x'])
  })
})
