import { describe, expect, it } from 'vitest'
import { searchFromWish, suggestSearches, usualSize, vintedSearchUrl } from './finds'
import { mkItem } from './stylist/fixtures'
import type { BoardPin } from './types'

const items = [
  mkItem({ id: 'a', category: 'Jeans', brand: 'Nudie Jeans', size: 'W32 L32', colors: ['Blå'] }),
  mkItem({ id: 'b', category: 'Jeans', brand: 'Nudie Jeans', size: 'W32 L32', colors: ['Svart'] }),
  mkItem({ id: 'c', category: 'Tröjor', brand: 'Arket', size: 'M', colors: ['Marin'] }),
  mkItem({ id: 'd', category: 'Överdelar', brand: 'Arket', size: 'M', colors: ['Vit'] }),
]
const pin = (palette: string[], tags: string[] = []) => ({ id: crypto.randomUUID(), kind: 'palette', imageId: null, text: '', palette, tags, createdAt: '', updatedAt: '', deletedAt: null }) as BoardPin

describe('vinted search url', () => {
  it('encodes text, newest first and a SEK price cap', () => {
    const u = new URL(vintedSearchUrl('brun jacka', 800))
    expect(u.hostname).toBe('www.vinted.se')
    expect(u.searchParams.get('search_text')).toBe('brun jacka')
    expect(u.searchParams.get('price_to')).toBe('800')
    expect(u.searchParams.get('currency')).toBe('SEK')
  })
})

describe('suggestions', () => {
  const s = suggestSearches({ items, pins: [pin(['Grön', 'Beige']), pin(['Grön'], ['workwear']), pin([], ['workwear'])], radar: [], budgetLeft: 900 })
  it('fills gaps with your usual size', () => {
    const jacket = s.find(x => x.id === 'gap-Jackor')!
    expect(jacket.text).toContain('jacka')
    expect(jacket.size).toBe('M')
    expect(jacket.priceTo).toBe(900)
  })
  it('puts the waist into jeans searches for brands you own', () => {
    expect(s.find(x => x.id === 'brand-Nudie Jeans')!.text).toBe('Nudie Jeans jeans W32')
  })
  it('picks up board colours you lack and your style words', () => {
    expect(s.some(x => x.id === 'color-Grön')).toBe(true)
    expect(s.some(x => x.text.startsWith('workwear'))).toBe(true)
  })
  it('sizes come from the owned items', () => expect(usualSize(items, 'Skjortor')).toBe('M'))
})

describe('wish', () => {
  it('pulls out price, size and filler words', () => {
    const w = searchFromWish('Jag letar efter en brun mockajacka till våren, max 800 kr', items)!
    expect(w.priceTo).toBe(800)
    expect(w.text).toBe('brun mockajacka våren')
    expect(w.size).toBe('M')
  })
  it('keeps an explicit jeans size in the text', () => {
    const w = searchFromWish('levis 501 W31 L32 under 400', items)!
    expect(w.text).toContain('W31')
    expect(w.priceTo).toBe(400)
  })
})

describe('compound words', () => {
  it('reads the category from the end of the word', () => {
    expect(searchFromWish('jeansskjorta', items)!.why).toContain('Skjortor')
    expect(searchFromWish('mockajacka', items)!.why).toContain('Jackor')
  })
})
