import { describe, expect, it } from 'vitest'
import { analyzeWardrobe } from './analysis'
import { mkItem, mkWear } from './fixtures'

const kinds = (r: ReturnType<typeof analyzeWardrobe>) => r.map(i => i.kind)

describe('analyzeWardrobe', () => {
  it('flags missing essentials', () => {
    const r = analyzeWardrobe({ items: [mkItem({ category: 'Tröjor' }), mkItem({ category: 'Tröjor', colors: ['Vit'] })], wearLogs: [], today: '2026-12-10' })
    expect(kinds(r)).toContain('missing')
    expect(r.find(i => i.kind === 'missing')!.title).toMatch(/underdel|byxor/i)
  })

  it('flags duplicates of same category and colour', () => {
    const items = [mkItem({ category: 'Överdelar', colors: ['Vit'] }), mkItem({ category: 'Överdelar', colors: ['Vit'] }), mkItem({ category: 'Jeans', colors: ['Blå'] })]
    const d = analyzeWardrobe({ items, wearLogs: [], today: '2026-12-10' }).find(i => i.kind === 'duplicate')
    expect(d?.itemIds).toHaveLength(2)
  })

  it('flags sleeping items not worn for 90+ days (or never, if older than 30 days)', () => {
    const items = [
      mkItem({ id: 'old', category: 'Tröjor', createdAt: '2026-01-01T00:00:00Z' }),
      mkItem({ id: 'fresh', category: 'Byxor', createdAt: '2026-12-01T00:00:00Z' }),
      mkItem({ id: 'used', category: 'Skor', createdAt: '2026-01-01T00:00:00Z' }),
    ]
    const s = analyzeWardrobe({ items, wearLogs: [mkWear('used', '2026-12-01')], today: '2026-12-10' }).find(i => i.kind === 'sleeping')
    expect(s?.itemIds).toEqual(['old'])
  })

  it('notes an all-neutral wardrobe', () => {
    const items = [mkItem({ category: 'Tröjor', colors: ['Grå'] }), mkItem({ category: 'Byxor', colors: ['Svart'] })]
    expect(kinds(analyzeWardrobe({ items, wearLogs: [], today: '2026-12-10' }))).toContain('palette')
  })

  it('flags season gaps: no warm layer for winter', () => {
    const items = [mkItem({ category: 'Överdelar' }), mkItem({ category: 'Shorts' })]
    const g = analyzeWardrobe({ items, wearLogs: [], today: '2026-12-10' }).filter(i => i.kind === 'season')
    expect(g.some(i => /vinter/i.test(i.title))).toBe(true)
  })

  it('returns nothing for an empty wardrobe', () => {
    expect(analyzeWardrobe({ items: [], wearLogs: [], today: '2026-12-10' })).toEqual([])
  })
})
