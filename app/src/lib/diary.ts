import type { DiaryEntry, Rating, WearLog } from './types'

/** One calendar day as the diary shows it: a real entry, or a day that only has wear logs (e.g. from "Bar idag"). */
export interface DayRecord {
  date: string
  itemIds: string[]
  entry: DiaryEntry | null
}

/** Merges diary entries with wear logs into one record per day, newest first. */
export function dayRecords(entries: DiaryEntry[], wearLogs: WearLog[]): DayRecord[] {
  const byDate = new Map<string, DayRecord>()
  for (const e of entries) if (!e.deletedAt) byDate.set(e.date, { date: e.date, itemIds: [...e.itemIds], entry: e })
  for (const l of wearLogs) {
    if (l.deletedAt) continue
    const d = byDate.get(l.date)
    if (!d) byDate.set(l.date, { date: l.date, itemIds: [l.itemId], entry: null })
    else if (!d.entry && !d.itemIds.includes(l.itemId)) d.itemIds.push(l.itemId)
  }
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date))
}

/** What has to change in the wear logs so that the given day matches the entry exactly. */
export function syncPlan(entry: Pick<DiaryEntry, 'date' | 'itemIds'>, logs: WearLog[]): { add: string[]; remove: string[] } {
  const live = logs.filter(l => !l.deletedAt && l.date === entry.date)
  const remove = live.filter(l => !entry.itemIds.includes(l.itemId)).map(l => l.id)
  const seen = new Set<string>()
  for (const l of live) if (entry.itemIds.includes(l.itemId)) {
    if (seen.has(l.itemId)) remove.push(l.id) // duplicate log for the same item and day
    seen.add(l.itemId)
  }
  const add = entry.itemIds.filter(id => !seen.has(id))
  return { add: [...new Set(add)], remove }
}

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export { addDays }

/** Monday-to-Sunday dates of the week that contains `today`. */
export function weekOf(today: string): string[] {
  const dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7 // 0 = Monday
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - dow))
}

/** Consecutive days with something logged, counting back from today (or yesterday if today is still empty). */
export function streak(days: DayRecord[], today: string): number {
  const logged = new Set(days.filter(d => d.itemIds.length > 0).map(d => d.date))
  let cur = logged.has(today) ? today : addDays(today, -1)
  let n = 0
  while (logged.has(cur)) { n++; cur = addDays(cur, -1) }
  return n
}

export const RATING_WEIGHT: Record<Rating | 'none', number> = { love: 1, ok: 0.4, none: 0.25, meh: -1.2 }

const WEEKDAYS = ['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag']
const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
export function weekdayOf(iso: string): string { return WEEKDAYS[(new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7] }
export function longDate(iso: string): string { return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}` }
export function monthName(iso: string): string { return MONTHS[Number(iso.slice(5, 7)) - 1] }
export function relativeDay(iso: string, today: string): string {
  if (iso === today) return 'Idag'
  if (iso === addDays(today, -1)) return 'Igår'
  const w = weekdayOf(iso)
  return w[0].toUpperCase() + w.slice(1)
}
