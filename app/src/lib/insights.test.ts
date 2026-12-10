import { describe, expect, it } from 'vitest'
import { byCategory, calendarWeeks, colorShare, cpwRanking, wearCounts, wornShare } from './insights'
import { mkItem, mkWear } from './stylist/fixtures'

const items = [mkItem({ id: 'a', category: 'Jeans', colors: ['Blå'], purchasePrice: 1000 }), mkItem({ id: 'b', category: 'Skor', colors: ['Brun'], purchasePrice: 2000 }), mkItem({ id: 'c', category: 'Jeans', colors: ['Blå'], purchasePrice: null })]
const logs = [mkWear('a', '2026-12-01'), mkWear('a', '2026-12-09'), mkWear('b', '2026-10-01')]

describe('insights', () => {
  it('sums wears per category', () => {
    expect(byCategory(items, wearCounts(logs))).toEqual([{ category: 'Jeans', items: 2, wears: 2 }, { category: 'Skor', items: 1, wears: 1 }])
  })
  it('counts colours by primary colour', () => {
    expect(colorShare(items).map(c => [c.name, c.n])).toEqual([['Blå', 2], ['Brun', 1]])
  })
  it('ranks by cost per wear, cheapest first, unworn last', () => {
    expect(cpwRanking(items, wearCounts(logs)).map(r => [r.item.id, r.cpw])).toEqual([['a', 500], ['b', 2000]])
  })
  it('builds Monday-first weeks ending this week', () => {
    const w = calendarWeeks('2026-12-10', 3)
    expect(w).toHaveLength(3)
    expect(w[2][0]).toBe('2026-12-07')
    expect(w[0][0]).toBe('2026-11-23')
  })
  it('share of the wardrobe worn in the last 30 days', () => {
    expect(wornShare(items, logs, '2026-12-10')).toBeCloseTo(1 / 3)
  })
})
