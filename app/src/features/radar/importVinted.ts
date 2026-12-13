import { saveImageBlob, type RadarDraft } from '../../db/repo'
import { conditionFrom, guessFromText, parseVintedLink, type ListingData } from '../../lib/vinted'

export interface Imported { draft: RadarDraft; guessed: ('kategori' | 'färg' | 'pris')[]; warning: string | null; title: string }

export class ImportError extends Error {}

/** Turns a pasted Vinted link into a radar draft: listing data from the server function, guesses from the link as backup. */
export async function importVinted(input: string, knownBrands: string[]): Promise<Imported> {
  const link = parseVintedLink(input)
  if (!link) throw new ImportError('Det där ser inte ut som en länk till en Vinted-annons. Den ska innehålla vinted.se/items/…')
  let data: ListingData = { ok: false }
  let warning: string | null = null
  try {
    const r = await fetch(`/api/vinted?url=${encodeURIComponent(link.url)}`)
    data = r.headers.get('content-type')?.includes('json') ? await r.json() : { ok: false, reason: 'Annonsen kunde inte läsas just nu.' }
  } catch { data = { ok: false, reason: 'Ingen anslutning.' } }
  if (!data.ok) warning = `${data.reason ?? 'Annonsen kunde inte läsas.'} Uppgifterna nedan är gissade från länken – fyll i priset.`

  const title = data.title || link.slugText
  const fromListing = guessFromText([data.category, data.color, title].filter(Boolean).join(' '), knownBrands)
  const fromLink = guessFromText(link.slugText, knownBrands)
  const brand = data.brand || fromListing.brand || fromLink.brand
  const category = guessFromText(data.category ?? '').category ?? fromListing.category ?? fromLink.category
  const colors = guessFromText(data.color ?? '').colors.length ? guessFromText(data.color ?? '').colors : fromListing.colors.length ? fromListing.colors : fromLink.colors
  const sek = data.currency === 'SEK'
  const price = sek ? data.price ?? null : null
  const extra = sek && (data.buyerFee || data.shipping) ? (data.buyerFee ?? 0) + (data.shipping ?? 0) : null
  if (data.ok && !sek && data.price) warning = `Priset står i ${data.currency} – fyll i vad det blir i kronor.`

  let imageId: string | null = null
  const img = data.images?.[0]
  if (img) {
    try {
      const r = await fetch(`/api/vinted?image=${encodeURIComponent(img)}`)
      if (r.ok && r.headers.get('content-type')?.startsWith('image/')) imageId = await saveImageBlob(await r.blob())
    } catch { /* the photo is a nice-to-have */ }
  }

  const guessed: Imported['guessed'] = []
  if (!category) guessed.push('kategori')
  if (!colors.length) guessed.push('färg')
  if (price == null) guessed.push('pris')
  return {
    title,
    warning,
    guessed,
    draft: {
      brand, model: guessFromText(title, brand ? [brand] : []).model || title,
      category: category ?? 'Överdelar', colors: colors.slice(0, 2), price, extraCost: extra, url: link.url, imageId,
      notes: '', status: 'watching', size: data.size ?? '', condition: conditionFrom(data.condition), source: 'vinted',
    },
  }
}
