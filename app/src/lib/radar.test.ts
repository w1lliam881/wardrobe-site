import { describe, expect, it } from 'vitest'
import { evaluateCandidate } from './radar'
import { mkItem } from './stylist/fixtures'
import { nearestColor, paletteFromPixels } from './palette'
import type { RadarItem } from './types'

const cand = (o: Partial<RadarItem>): RadarItem => ({
  id: 'r1', brand: 'X', model: 'Kandidat', category: 'Skor', colors: ['Brun'], price: 1500, url: '', imageId: null, notes: '', status: 'watching',
  createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z', deletedAt: null, ...o,
})
const wardrobe = [
  mkItem({ id: 't', category: 'Överdelar', colors: ['Vit'] }), mkItem({ id: 't2', category: 'Tröjor', colors: ['Marin'] }),
  mkItem({ id: 'b', category: 'Jeans', colors: ['Blå'] }), mkItem({ id: 'b2', category: 'Byxor', colors: ['Beige'] }),
]
const run = (c: RadarItem, items = wardrobe) => evaluateCandidate({ candidate: c, items, wearLogs: [], outfits: [], today: '2026-12-10' })

describe('evaluateCandidate', () => {
  it('says buy for something that fills a gap and combines well', () => {
    const e = run(cand({}))
    expect(e.fillsGap).toBe(true)
    expect(e.verdict).toBe('köp')
    expect(e.newCombos).toBeGreaterThan(0)
    expect(e.reasons[0]).toMatch(/inga skor/)
  })
  it('says skip for a duplicate', () => {
    const e = run(cand({ category: 'Överdelar', colors: ['Vit'], createdAt: '2026-12-09T00:00:00Z' }), [...wardrobe, mkItem({ id: 't3', category: 'Överdelar', colors: ['Vit'] })])
    expect(e.duplicates.length).toBe(2)
    expect(e.verdict).toBe('skippa')
  })
  it('asks to wait when a good candidate was just added, and buys once it has stayed', () => {
    const big = [...wardrobe, mkItem({ id: 's', category: 'Skor', colors: ['Svart'] }), mkItem({ id: 's2', category: 'Skor', colors: ['Brun'] }),
      mkItem({ id: 'b3', category: 'Byxor', colors: ['Grå'] }), mkItem({ id: 'b4', category: 'Jeans', colors: ['Svart'] }),
      mkItem({ id: 'j', category: 'Jackor', colors: ['Brun'] }), mkItem({ id: 'a', category: 'Accessoarer', colors: ['Grå'] })]
    const fresh = run(cand({ category: 'Skjortor', colors: ['Vit'], createdAt: '2026-12-09T00:00:00Z' }), big)
    expect(fresh.verdict).toBe('vänta')
    expect(fresh.reasons.at(-1)).toMatch(/Sov på saken/)
    expect(run(cand({ category: 'Skjortor', colors: ['Vit'] }), big).verdict).toBe('köp')
    expect(run(cand({ category: 'Skjortor', colors: ['Vit'], createdAt: '2026-12-09T00:00:00Z', source: 'vinted' }), big).verdict).toBe('köp')
  })
})

describe('palette', () => {
  it('maps pixels to the nearest wardrobe colour', () => {
    expect(nearestColor(20, 20, 20)).toBe('Svart')
    expect(nearestColor(250, 248, 240)).toBe('Vit')
  })
  it('returns dominant colours, ignoring transparent pixels', () => {
    const px = [...Array(70).fill([20, 20, 20, 255]).flat(), ...Array(30).fill([250, 248, 240, 255]).flat(), ...Array(50).fill([200, 0, 0, 0]).flat()]
    expect(paletteFromPixels(px)).toEqual(['Svart', 'Vit'])
  })
})

describe('budget and second hand', () => {
  const big = [...wardrobe, mkItem({ id: 's', category: 'Skor', colors: ['Svart'] }), mkItem({ id: 's2', category: 'Skor', colors: ['Brun'] }),
    mkItem({ id: 'b3', category: 'Byxor', colors: ['Grå'] }), mkItem({ id: 'b4', category: 'Jeans', colors: ['Svart'] }),
    mkItem({ id: 'j', category: 'Jackor', colors: ['Brun'] }), mkItem({ id: 'a', category: 'Accessoarer', colors: ['Grå'] })]
  const good = cand({ category: 'Skjortor', colors: ['Vit'], price: 400, extraCost: 90 })
  const withBudget = (left: number) => evaluateCandidate({ candidate: good, items: big, wearLogs: [], outfits: [], today: '2026-12-10', budget: { monthly: 1000, spent: 1000 - left, left, month: 'december' } })

  it('counts fees and shipping in the cost and says what is left', () => {
    const e = withBudget(800)
    expect(e.cost).toBe(490)
    expect(e.budgetAfter).toBe(310)
    expect(e.verdict).toBe('köp')
    expect(e.reasons.at(-1)).toMatch(/Ryms i budgeten – 310 kr kvar i december/)
  })
  it('never says buy when it breaks the budget', () => {
    const e = withBudget(300)
    expect(e.verdict).not.toBe('köp')
    expect(e.reasons[0]).toMatch(/Spräcker budgeten för december: 300 kr kvar, den kostar 490 kr/)
  })
  it('flags worn condition', () => {
    const e = run(cand({ condition: 'Sliten' }))
    expect(e.reasons.some(r => /slitet/.test(r))).toBe(true)
  })
})
