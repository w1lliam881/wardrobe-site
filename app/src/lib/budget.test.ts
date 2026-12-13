import { describe, expect, it } from 'vitest'
import { budgetState, interestProfile } from './budget'
import { mkItem } from './stylist/fixtures'
import type { RadarItem } from './types'

describe('budgetState', () => {
  it('sums this month\'s purchases', () => {
    const items = [mkItem({ category: 'Skor', purchaseDate: '2026-12-02', purchasePrice: 700 }), mkItem({ category: 'Skor', purchaseDate: '2026-11-30', purchasePrice: 900 })]
    expect(budgetState(1500, items, '2026-12-13')).toEqual({ monthly: 1500, spent: 700, left: 800, month: 'december' })
    expect(budgetState(null, items, '2026-12-13')).toBeNull()
  })
})

describe('interestProfile', () => {
  const r = (o: Partial<RadarItem>): RadarItem => ({ id: Math.random().toString(), brand: '', model: '', category: 'Jackor', colors: ['Brun'], price: 1000, url: '', imageId: null, notes: '', status: 'watching', createdAt: '', updatedAt: '', deletedAt: null, ...o })
  it('summarises what keeps showing up', () => {
    const p = interestProfile([r({ brand: 'Arket' }), r({ brand: 'Arket', status: 'dropped', price: 500 }), r({ category: 'Skor', colors: ['Svart'], status: 'bought' })])
    expect(p.categories[0]).toEqual(['Jackor', 2])
    expect(p.brands[0]).toEqual(['Arket', 2])
    expect(p).toMatchObject({ count: 3, avgPrice: 833, dropped: 1, bought: 1 })
  })
})
