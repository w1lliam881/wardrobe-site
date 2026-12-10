import { db } from './db'
import type { Item, Outfit } from '../lib/types'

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
  await db.transaction('rw', db.items, db.wearLogs, db.outfits, async () => {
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
  })
}
