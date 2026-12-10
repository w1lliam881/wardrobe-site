import { db } from './db'
import { addDays } from '../lib/diary'
import { localDate } from '../lib/format'
import type { BoardPin, DiaryEntry, Item, Outfit, RadarItem } from '../lib/types'

type S = Pick<Item, 'brand' | 'model' | 'category' | 'size' | 'colors' | 'fit' | 'condition' | 'purchasePrice' | 'resaleValue' | 'purchaseDate' | 'tags' | 'notes'>

const SEED: S[] = [
  { brand: 'Fjällmark', model: 'Arbetsjacka i canvas', category: 'Jackor', size: 'M', colors: ['Brun'], fit: 'Relaxed', condition: 'Mycket bra', purchasePrice: 2499, resaleValue: 1400, purchaseDate: '2024-10-02', tags: ['workwear', 'höst'], notes: 'Blir bättre för varje tvätt.' },
  { brand: 'Nordväv', model: 'Overshirt ullfilt', category: 'Skjortor', size: 'M', colors: ['Grön'], fit: 'Regular', condition: 'Bra', purchasePrice: 1599, resaleValue: 700, purchaseDate: '2023-11-14', tags: ['ull', 'lager'], notes: '' },
  { brand: 'Indigo & Co', model: 'Straight 32/32', category: 'Jeans', size: '32/32', colors: ['Blå'], fit: 'Regular', condition: 'Bra', purchasePrice: 1399, resaleValue: 600, purchaseDate: '2022-05-20', tags: ['denim'], notes: 'Lagad i grenen 2025.' },
  { brand: 'Strand', model: 'Oxfordskjorta', category: 'Skjortor', size: 'M', colors: ['Vit'], fit: 'Slim', condition: 'Mycket bra', purchasePrice: 899, resaleValue: 300, purchaseDate: '2025-03-01', tags: ['kontor'], notes: '' },
  { brand: 'Hamnverket', model: 'Marinblå lammull', category: 'Tröjor', size: 'L', colors: ['Marin'], fit: 'Regular', condition: 'Bra', purchasePrice: 1199, resaleValue: 450, purchaseDate: '2021-12-01', tags: ['ull', 'vinter'], notes: 'Tvättas för hand.' },
  { brand: 'Kilometer', model: 'Läderkänga', category: 'Skor', size: '43', colors: ['Brun'], fit: null, condition: 'Mycket bra', purchasePrice: 3299, resaleValue: 2000, purchaseDate: '2024-09-10', tags: ['läder', 'goodyear'], notes: 'Vaxa varannan månad.' },
  { brand: 'Basic Lab', model: 'Tung t-shirt', category: 'Överdelar', size: 'M', colors: ['Vit'], fit: 'Relaxed', condition: 'Bra', purchasePrice: 349, resaleValue: null, purchaseDate: '2025-06-01', tags: ['bas'], notes: '' },
  { brand: 'Basic Lab', model: 'Tung t-shirt', category: 'Överdelar', size: 'M', colors: ['Svart'], fit: 'Relaxed', condition: 'Ny', purchasePrice: 349, resaleValue: null, purchaseDate: '2025-06-01', tags: ['bas'], notes: '' },
  { brand: 'Fjällmark', model: 'Chinos i twill', category: 'Byxor', size: '32', colors: ['Beige'], fit: 'Relaxed', condition: 'Bra', purchasePrice: 1099, resaleValue: 400, purchaseDate: '2024-04-18', tags: ['vår'], notes: '' },
  { brand: 'Okänt (second hand)', model: 'Vintage collegetröja', category: 'Tröjor', size: 'L', colors: ['Grå'], fit: 'Oversize', condition: 'Sliten', purchasePrice: 180, resaleValue: 250, purchaseDate: '2023-08-05', tags: ['vintage', 'loppis'], notes: 'Hittad på loppis i Göteborg.' },
  { brand: 'Atelier Sju', model: 'Stickad mössa', category: 'Accessoarer', size: 'One size', colors: ['Röd'], fit: null, condition: 'Mycket bra', purchasePrice: 399, resaleValue: 150, purchaseDate: '2024-12-01', tags: ['vinter'], notes: '' },
  { brand: 'Indigo & Co', model: 'Denimjacka typ III', category: 'Jackor', size: 'M', colors: ['Blå'], fit: 'Regular', condition: 'Bra', purchasePrice: 1699, resaleValue: 900, purchaseDate: '2022-05-20', tags: ['denim'], notes: '' },
]

const BASE = Date.parse('2026-11-01T10:00:00Z')
const DAY = 86400000

/** Removes the example items that version 1 added automatically (matched exactly on brand, model and creation time). */
export async function removeLegacyExamples(): Promise<void> {
  if (!(await db.meta.get('seeded')) || (await db.meta.get('examplesRemoved'))) return
  await db.transaction('rw', db.items, db.wearLogs, db.meta, async () => {
    const all = await db.items.toArray()
    const ids = all.filter(i => SEED.some((s, n) =>
      s.brand === i.brand && s.model === i.model && i.imageId === null && i.createdAt === new Date(BASE + n * DAY).toISOString())).map(i => i.id)
    await db.items.bulkDelete(ids)
    const logs = await db.wearLogs.where('itemId').anyOf(ids).primaryKeys()
    await db.wearLogs.bulkDelete(logs)
    await db.meta.put({ key: 'examplesRemoved', value: '1' })
  })
}

/** Demo data, only loaded when the page is opened with ?demo (used for screenshots). */
export async function seedDemo(): Promise<void> {
  if ((await db.items.count()) > 0) return
  await db.transaction('rw', [db.items, db.wearLogs, db.outfits, db.entries, db.radar, db.pins], async () => {
    const items: Item[] = SEED.map((s, i) => {
      const t = new Date(BASE + i * DAY).toISOString()
      return { ...s, id: crypto.randomUUID(), catalogNo: i + 1, imageId: null, createdAt: t, updatedAt: t, deletedAt: null }
    })
    await db.items.bulkAdd(items)
    const wears = [9, 14, 22, 6, 11, 18, 30, 12, 7, 4, 3, 8]
    for (const [i, n] of wears.entries())
      for (let k = 0; k < n; k++) {
        const t = new Date(BASE - k * 3 * DAY).toISOString()
        await db.wearLogs.add({ id: crypto.randomUUID(), itemId: items[i].id, date: t.slice(0, 10), createdAt: t, updatedAt: t, deletedAt: null })
      }
    let n = 0
    const o = (name: string, idx: number[], occasion: Outfit['occasion'], seasons: Outfit['seasons'], notes = ''): Outfit => {
      const t = new Date(BASE + n++ * DAY).toISOString()
      return { id: crypto.randomUUID(), name, itemIds: idx.map(i => items[i].id), occasion, seasons, notes, createdAt: t, updatedAt: t, deletedAt: null }
    }
    await db.outfits.bulkAdd([
      o('Verkstad på lördag', [0, 6, 2, 5], 'Helg', ['Höst'], 'Arbetsjackan öppen, kängorna snörda löst.'),
      o('Torsdag på kontoret', [3, 4, 8, 5], 'Jobb', ['Höst', 'Vinter']),
      o('Loppisrunda', [9, 11, 2, 10], 'Vardag', ['Vinter']),
      o('Middag ute', [1, 7, 8, 5], 'Dejt', []),
    ])

    // Diary: the last three weeks, relative to today so the week strip is filled.
    const today = localDate()
    const diary: [number, number[], DiaryEntry['rating'], DiaryEntry['occasion'], string][] = [
      [1, [4, 2, 5, 10], 'love', 'Vardag', 'Kallt och klart. Mössan gjorde hela looken.'],
      [2, [3, 4, 8, 5], 'love', 'Jobb', ''],
      [3, [9, 2, 11, 5], 'ok', 'Vardag', 'Loppis i Majorna.'],
      [5, [6, 2, 0, 5], 'love', 'Helg', 'Verkstad hela dagen.'],
      [6, [1, 7, 8, 5], 'ok', 'Dejt', ''],
      [7, [4, 2, 5], 'love', 'Jobb', ''],
      [8, [9, 8, 11, 5], 'meh', 'Vardag', 'Collegetröjan och chinos – nej.'],
      [9, [3, 4, 8, 5], 'love', 'Jobb', 'Bästa kontorslooken.'],
      [11, [6, 2, 0, 5, 10], 'ok', 'Helg', ''],
      [12, [7, 2, 11], null, null, ''],
      [14, [4, 2, 5, 10], 'love', 'Vardag', ''],
      [15, [3, 8, 5], 'ok', 'Jobb', ''],
      [16, [1, 2, 5], 'love', 'Dejt', 'Overshirten är underskattad.'],
      [19, [9, 2, 5], 'ok', 'Vardag', ''],
    ]
    for (const [ago, idx, rating, occasion, note] of diary) {
      const date = addDays(today, -ago)
      const t = `${date}T19:00:00.000Z`
      const e: DiaryEntry = { id: crypto.randomUUID(), date, itemIds: idx.map(i => items[i].id), photoId: null, rating, occasion, note, outfitId: null, createdAt: t, updatedAt: t, deletedAt: null }
      await db.entries.add(e)
      await db.wearLogs.bulkAdd(e.itemIds.map(itemId => ({ id: crypto.randomUUID(), itemId, date, entryId: e.id, createdAt: t, updatedAt: t, deletedAt: null })))
    }

    const r = (ago: number, d: Omit<RadarItem, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'imageId' | 'status' | 'url'>, status: RadarItem['status'] = 'watching'): RadarItem => {
      const t = `${addDays(today, -ago)}T12:00:00.000Z`
      return { ...d, id: crypto.randomUUID(), imageId: null, url: '', status, createdAt: t, updatedAt: t, deletedAt: null }
    }
    await db.radar.bulkAdd([
      r(21, { brand: 'Strand', model: 'Vit sneaker i läder', category: 'Skor', colors: ['Vit'], price: 1299, notes: 'Något lättare än kängorna till våren.' }),
      r(1, { brand: 'Fjällmark', model: 'Ullrock', category: 'Jackor', colors: ['Grå'], price: 3900, notes: 'Såg den i skyltfönstret.' }),
      r(9, { brand: 'Hamnverket', model: 'Marin rundhalsad ull', category: 'Tröjor', colors: ['Marin'], price: 1099, notes: '' }),
      r(30, { brand: 'Atelier Sju', model: 'Halsduk i lammull', category: 'Accessoarer', colors: ['Grön'], price: 549, notes: '' }, 'dropped'),
    ])

    const pin = (ago: number, d: Omit<BoardPin, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'imageId'>): BoardPin => {
      const t = `${addDays(today, -ago)}T12:00:00.000Z`
      return { ...d, imageId: null, id: crypto.randomUUID(), createdAt: t, updatedAt: t, deletedAt: null }
    }
    await db.pins.bulkAdd([
      pin(1, { kind: 'note', text: 'Mer textur, färre logotyper.', palette: [], tags: ['regler'] }),
      pin(2, { kind: 'palette', text: 'Hamn i november', palette: ['Marin', 'Grå', 'Beige', 'Brun'], tags: ['vinter'] }),
      pin(3, { kind: 'note', text: 'Ett plagg in – ett ut. Sälj collegetröjan?', palette: [], tags: ['regler'] }),
      pin(4, { kind: 'palette', text: 'Verkstadsgolv', palette: ['Brun', 'Blå', 'Vit'], tags: ['workwear'] }),
      pin(6, { kind: 'palette', text: 'Skog och rost', palette: ['Grön', 'Röd', 'Beige'], tags: ['höst'] }),
      pin(8, { kind: 'note', text: 'Kortare jacka, vidare byxa. Testa proportionerna.', palette: [], tags: ['workwear'] }),
    ])
  })
}
