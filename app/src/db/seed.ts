import { db } from './db'
import type { Item } from '../lib/types'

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

export async function seedIfEmpty(): Promise<void> {
  if (await db.meta.get('seeded')) return
  await db.transaction('rw', db.items, db.meta, db.wearLogs, async () => {
    if (await db.meta.get('seeded')) return
    const base = Date.parse('2026-11-01T10:00:00Z')
    const items: Item[] = SEED.map((s, i) => {
      const t = new Date(base + i * 86400000).toISOString()
      return { ...s, id: crypto.randomUUID(), catalogNo: i + 1, imageId: null, createdAt: t, updatedAt: t, deletedAt: null }
    })
    await db.items.bulkAdd(items)
    const wears = [9, 14, 22, 6, 11, 18, 30, 12, 7, 4, 3, 8]
    for (const [i, n] of wears.entries())
      for (let k = 0; k < n; k++) {
        const t = new Date(base - k * 3 * 86400000).toISOString()
        await db.wearLogs.add({ id: crypto.randomUUID(), itemId: items[i].id, date: t.slice(0, 10), createdAt: t, updatedAt: t, deletedAt: null })
      }
    await db.meta.put({ key: 'seeded', value: '1' })
  })
}
