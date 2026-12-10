import { describe, expect, it } from 'vitest'
import { dayRecords, longDate, relativeDay, streak, syncPlan, weekOf } from './diary'
import type { DiaryEntry, WearLog } from './types'

const log = (id: string, itemId: string, date: string, deletedAt: string | null = null): WearLog =>
  ({ id, itemId, date, createdAt: date, updatedAt: date, deletedAt })
const entry = (date: string, itemIds: string[], o: Partial<DiaryEntry> = {}): DiaryEntry =>
  ({ id: `e-${date}`, date, itemIds, photoId: null, rating: null, occasion: null, note: '', outfitId: null, createdAt: date, updatedAt: date, deletedAt: null, ...o })

describe('dayRecords', () => {
  it('merges entries and log-only days, newest first', () => {
    const r = dayRecords([entry('2026-12-08', ['a', 'b'])], [log('1', 'a', '2026-12-08'), log('2', 'c', '2026-12-09'), log('3', 'd', '2026-12-09'), log('4', 'x', '2026-12-07', 'gone')])
    expect(r.map(d => d.date)).toEqual(['2026-12-09', '2026-12-08'])
    expect(r[0]).toMatchObject({ itemIds: ['c', 'd'], entry: null })
    expect(r[1].itemIds).toEqual(['a', 'b'])
  })
  it('lets the entry decide which items belong to its day', () => {
    const r = dayRecords([entry('2026-12-08', ['a'])], [log('1', 'z', '2026-12-08')])
    expect(r[0].itemIds).toEqual(['a'])
  })
})

describe('syncPlan', () => {
  it('adds missing items, removes items no longer in the entry and duplicates', () => {
    const logs = [log('1', 'a', '2026-12-08'), log('2', 'b', '2026-12-08'), log('3', 'a', '2026-12-08'), log('4', 'c', '2026-12-07')]
    const plan = syncPlan({ date: '2026-12-08', itemIds: ['a', 'd'] }, logs)
    expect(plan.add).toEqual(['d'])
    expect(plan.remove.sort()).toEqual(['2', '3'])
  })
})

describe('calendar helpers', () => {
  it('weekOf returns Monday to Sunday', () => {
    expect(weekOf('2026-12-10')).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'])
    expect(weekOf('2026-12-13')[0]).toBe('2026-12-07')
  })
  it('counts the streak back from today or yesterday', () => {
    const days = dayRecords([], [log('1', 'a', '2026-12-09'), log('2', 'a', '2026-12-08'), log('3', 'a', '2026-12-06')])
    expect(streak(days, '2026-12-10')).toBe(2)
    expect(streak(days, '2026-12-11')).toBe(0)
  })
  it('formats Swedish dates', () => {
    expect(longDate('2026-12-10')).toBe('10 december')
    expect(relativeDay('2026-12-10', '2026-12-10')).toBe('Idag')
    expect(relativeDay('2026-12-09', '2026-12-10')).toBe('Igår')
    expect(relativeDay('2026-12-07', '2026-12-10')).toBe('Måndag')
  })
})
