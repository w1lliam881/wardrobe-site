import { describe, expect, it } from 'vitest'
import { colorPairScore, currentSeason, suggestOutfits, type EngineInput } from './engine'
import { mkItem, mkOutfit, mkWear } from './fixtures'

const base: Omit<EngineInput, 'items'> = { wearLogs: [], outfits: [], occasion: null, season: null, today: '2026-12-10' }

describe('currentSeason', () => {
  it('maps months to Swedish seasons', () => {
    expect(currentSeason('2026-12-10')).toBe('Vinter')
    expect(currentSeason('2026-04-01')).toBe('Vår')
    expect(currentSeason('2026-07-15')).toBe('Sommar')
    expect(currentSeason('2026-10-01')).toBe('Höst')
  })
})

describe('colorPairScore', () => {
  it('neutrals go with everything, clashing accents score low', () => {
    expect(colorPairScore('Marin', 'Beige')).toBe(1)
    expect(colorPairScore('Röd', 'Svart')).toBe(1)
    expect(colorPairScore('Röd', 'Grön')).toBeLessThan(0.4)
    expect(colorPairScore('Blå', 'Grön')).toBeGreaterThan(colorPairScore('Röd', 'Grön'))
  })
})

describe('suggestOutfits', () => {
  it('returns nothing without at least one top and one bottom', () => {
    expect(suggestOutfits({ ...base, items: [mkItem({ category: 'Tröjor' })] })).toEqual([])
  })

  it('every suggestion has exactly one bottom, one main top and shoes when shoes exist', () => {
    const items = [
      mkItem({ id: 't1', category: 'Överdelar' }), mkItem({ id: 't2', category: 'Skjortor' }),
      mkItem({ id: 'b1', category: 'Jeans' }), mkItem({ id: 's1', category: 'Skor' }),
    ]
    const r = suggestOutfits({ ...base, items, limit: 3 })
    expect(r.length).toBeGreaterThan(0)
    for (const s of r) {
      expect(s.itemIds).toContain('b1')
      expect(s.itemIds).toContain('s1')
      expect(s.itemIds.filter(id => id === 't1' || id === 't2').length).toBe(1)
      expect(s.reasons.length).toBeGreaterThan(0)
    }
  })

  it('prefers harmonious colours', () => {
    const items = [
      mkItem({ id: 'red', category: 'Tröjor', colors: ['Röd'] }),
      mkItem({ id: 'navy', category: 'Tröjor', colors: ['Marin'] }),
      mkItem({ id: 'green', category: 'Byxor', colors: ['Grön'] }),
    ]
    expect(suggestOutfits({ ...base, items, limit: 1 })[0].itemIds).toContain('navy')
  })

  it('avoids shorts and drops beanies in summer, adds outerwear in winter', () => {
    const items = [
      mkItem({ id: 'tee', category: 'Överdelar' }),
      mkItem({ id: 'shorts', category: 'Shorts', colors: ['Beige'] }),
      mkItem({ id: 'jeans', category: 'Jeans', colors: ['Blå'] }),
      mkItem({ id: 'coat', category: 'Jackor', colors: ['Brun'] }),
      mkItem({ id: 'beanie', category: 'Accessoarer', colors: ['Grå'] }),
    ]
    const winter = suggestOutfits({ ...base, items, season: 'Vinter', limit: 1 })[0].itemIds
    expect(winter).toContain('jeans')
    expect(winter).toContain('coat')
    const summer = suggestOutfits({ ...base, items, season: 'Sommar', limit: 1 })[0].itemIds
    expect(summer).toContain('shorts')
    expect(summer).not.toContain('beanie')
    expect(summer).not.toContain('coat')
  })

  it('prefers shirts over tees for work and penalises worn-out items', () => {
    const items = [
      mkItem({ id: 'tee', category: 'Överdelar' }),
      mkItem({ id: 'shirt', category: 'Skjortor', colors: ['Vit'] }),
      mkItem({ id: 'chinos', category: 'Byxor', colors: ['Beige'] }),
      mkItem({ id: 'worn', category: 'Byxor', colors: ['Beige'], condition: 'Sliten' }),
    ]
    const r = suggestOutfits({ ...base, items, occasion: 'Jobb', limit: 1 })[0].itemIds
    expect(r).toEqual(expect.arrayContaining(['shirt', 'chinos']))
  })

  it('favours items not worn recently', () => {
    const items = [
      mkItem({ id: 'a', category: 'Tröjor', colors: ['Grå'] }),
      mkItem({ id: 'b', category: 'Tröjor', colors: ['Grå'] }),
      mkItem({ id: 'j', category: 'Jeans', colors: ['Blå'] }),
    ]
    const wearLogs = [mkWear('a', '2026-12-09'), mkWear('a', '2026-12-08')]
    expect(suggestOutfits({ ...base, items, wearLogs, limit: 1 })[0].itemIds).toContain('b')
  })

  it('mustInclude restricts suggestions to ones containing the item', () => {
    const items = [
      mkItem({ id: 'x', category: 'Jackor', colors: ['Brun'] }),
      mkItem({ id: 't', category: 'Överdelar', colors: ['Vit'] }),
      mkItem({ id: 'j', category: 'Jeans', colors: ['Blå'] }),
    ]
    for (const s of suggestOutfits({ ...base, items, season: 'Sommar', mustInclude: 'x', limit: 3 })) expect(s.itemIds).toContain('x')
  })

  it('suggestions are diverse: no two share more than two items', () => {
    const items = ['Svart', 'Vit', 'Grå', 'Marin'].flatMap((c, i) => [
      mkItem({ id: `t${i}`, category: 'Tröjor', colors: [c] }), mkItem({ id: `b${i}`, category: 'Byxor', colors: [c] }),
    ])
    const r = suggestOutfits({ ...base, items, limit: 3 })
    expect(r).toHaveLength(3)
    for (let i = 0; i < r.length; i++)
      for (let k = i + 1; k < r.length; k++)
        expect(r[i].itemIds.filter(id => r[k].itemIds.includes(id)).length).toBeLessThanOrEqual(2)
  })

  it('a different seed can give different suggestions, same seed is stable', () => {
    const items = ['Svart', 'Vit', 'Grå', 'Marin', 'Beige'].flatMap((c, i) => [
      mkItem({ id: `t${i}`, category: 'Tröjor', colors: [c] }), mkItem({ id: `b${i}`, category: 'Byxor', colors: [c] }),
    ])
    const a = suggestOutfits({ ...base, items, seed: 1 })
    expect(suggestOutfits({ ...base, items, seed: 1 })).toEqual(a)
    const seeds = [2, 3, 4, 5, 6].map(seed => JSON.stringify(suggestOutfits({ ...base, items, seed }).map(s => s.itemIds)))
    expect(seeds.some(s => s !== JSON.stringify(a.map(x => x.itemIds)))).toBe(true)
  })

  it('marks combinations already saved as a look', () => {
    const items = [mkItem({ id: 't', category: 'Tröjor' }), mkItem({ id: 'b', category: 'Byxor' })]
    const r = suggestOutfits({ ...base, items, outfits: [mkOutfit(['t', 'b'])] })
    expect(r[0].savedAs).toBe('o-t-b')
  })

  it('writes natural Swedish colour reasons', () => {
    const items = [
      mkItem({ id: 'r', category: 'Accessoarer', colors: ['Röd'] }), mkItem({ id: 't', category: 'Tröjor', colors: ['Marin'] }),
      mkItem({ id: 'b', category: 'Byxor', colors: ['Beige'] }), mkItem({ id: 's', category: 'Skor', colors: ['Brun'] }),
    ]
    const r = suggestOutfits({ ...base, items, season: 'Vinter', limit: 1 })[0]
    expect(r.reasons[0]).toMatch(/^Rött får lysa mot \p{L}+, \p{L}+ och \p{L}+\.$/u)
  })

  it('ignores deleted items', () => {
    const items = [mkItem({ id: 't', category: 'Tröjor' }), mkItem({ id: 'b', category: 'Byxor', deletedAt: '2026-01-02T00:00:00Z' })]
    expect(suggestOutfits({ ...base, items })).toEqual([])
  })
})
