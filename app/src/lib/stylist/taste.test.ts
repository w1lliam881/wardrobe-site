import { describe, expect, it } from 'vitest'
import { learnTaste, tasteScore, topPairs, bestPair } from './taste'
import { suggestOutfits, type EngineInput } from './engine'
import { mkItem } from './fixtures'
import type { DayRecord } from '../diary'
import type { DiaryEntry, Rating } from '../types'

const day = (date: string, itemIds: string[], rating: Rating | null, occasion: DiaryEntry['occasion'] = null): DayRecord => ({
  date, itemIds,
  entry: { id: date, date, itemIds, photoId: null, rating, occasion, note: '', outfitId: null, createdAt: date, updatedAt: date, deletedAt: null },
})

describe('learnTaste', () => {
  it('rewards loved pairs and punishes disliked ones', () => {
    const t = learnTaste([day('2026-12-01', ['a', 'b'], 'love'), day('2026-12-02', ['a', 'b'], 'love'), day('2026-12-03', ['a', 'c'], 'meh')])
    expect(tasteScore(t, ['a', 'b'], null)).toBeGreaterThan(0)
    expect(tasteScore(t, ['a', 'c'], null)).toBeLessThan(tasteScore(t, ['a', 'b'], null))
    expect(topPairs(t)[0]).toMatchObject({ a: 'a', b: 'b', n: 2, love: 2 })
    expect(bestPair(t, ['a', 'c'])).toBeNull()
  })
  it('learns which items suit an occasion', () => {
    const t = learnTaste([day('2026-12-01', ['s'], 'love', 'Jobb')])
    expect(tasteScore(t, ['s'], 'Jobb')).toBeGreaterThan(tasteScore(t, ['s'], 'Fest'))
  })
})

describe('engine with taste', () => {
  const items = [
    mkItem({ id: 't1', category: 'Överdelar', colors: ['Vit'], model: 'Vit tee' }),
    mkItem({ id: 't2', category: 'Överdelar', colors: ['Svart'], model: 'Svart tee' }),
    mkItem({ id: 'b1', category: 'Jeans', colors: ['Blå'], model: 'Jeans' }),
  ]
  const base: Omit<EngineInput, 'taste'> = { items, wearLogs: [], outfits: [], occasion: null, season: null, today: '2026-12-10', limit: 1 }
  it('prefers combinations the diary loved and explains why', () => {
    const plain = suggestOutfits(base)[0]
    const loved = plain.itemIds.includes('t1') ? 't2' : 't1'
    const taste = learnTaste([day('2026-11-01', [loved, 'b1'], 'love'), day('2026-11-02', [loved, 'b1'], 'love')])
    const r = suggestOutfits({ ...base, taste })[0]
    expect(r.itemIds).toContain(loved)
    expect(r.reasons[0]).toMatch(/burna ihop 2 gånger, klockrent varje gång/)
  })
})
