import { guessFromText } from './vinted'
import { categoryIn } from './finds'
import type { Category } from './types'

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i

/** Skips folders, macOS resource forks and anything that isn't an image. */
export function isImageEntry(path: string): boolean {
  const name = path.split('/').pop() ?? ''
  if (!name || name.startsWith('.') || path.includes('__MACOSX/')) return false
  return IMAGE_EXT.test(name)
}

/** "Brun Mockajacka (1).png" -> "brun mockajacka": the key two formats of one photo share. */
export function baseKey(path: string): string {
  const name = (path.split('/').pop() ?? path).replace(IMAGE_EXT, '')
  return name.toLowerCase().replace(/[\s_-]*\(\d+\)$/, '').replace(/[\s_-]+/g, ' ').trim()
}

const rank = (p: string) => (/\.png$/i.test(p) ? 0 : /\.webp$/i.test(p) ? 1 : /\.jpe?g$/i.test(p) ? 2 : 3)

/**
 * One file per photo: when the same name exists as PNG and JPG, keep the PNG
 * (lossless, keeps a cut-out background). Order follows the archive.
 */
export function pickOnePerPhoto(paths: string[]): { keep: string[]; skipped: number } {
  const best = new Map<string, string>()
  const images = paths.filter(isImageEntry)
  for (const p of images) {
    const k = baseKey(p)
    const cur = best.get(k)
    if (!cur || rank(p) < rank(cur)) best.set(k, p)
  }
  const keep = images.filter(p => best.get(baseKey(p)) === p)
  return { keep, skipped: images.length - keep.length }
}

/** Camera/export names carry no meaning: "IMG_1234", "DSC0042", "image-7", "1". */
const MEANINGLESS = /^(img|dsc|dscn|dcim|pxl|photo|image|bild|foto|screenshot|skärmavbild|untitled|unnamed)?[\s_-]*\d*$/i

export interface ImportGuess { brand: string; model: string; category: Category; colors: string[] }

/** What can be read from a file name. The rest the user fills in afterwards. */
export function guessFromFileName(path: string, n: number, knownBrands: string[] = []): ImportGuess {
  const raw = (path.split('/').pop() ?? '').replace(IMAGE_EXT, '').replace(/[\s_-]*\(\d+\)$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!raw || MEANINGLESS.test(raw)) return { brand: '', model: `Plagg ${n}`, category: 'Överdelar', colors: [] }
  const g = guessFromText(raw.replace(/-/g, ' '), knownBrands)
  return { brand: g.brand, model: g.model || `Plagg ${n}`, category: g.category ?? categoryIn(raw) ?? 'Överdelar', colors: g.colors }
}

/** 64-bit average hash as 16 hex chars; near-identical photos land within a few bits. */
export function averageHash(gray: ArrayLike<number>): string {
  let sum = 0
  for (let i = 0; i < gray.length; i++) sum += gray[i]
  const avg = sum / gray.length
  let out = ''
  for (let i = 0; i < gray.length; i += 4) {
    let nib = 0
    for (let j = 0; j < 4; j++) nib = (nib << 1) | (gray[i + j] > avg ? 1 : 0)
    out += nib.toString(16)
  }
  return out
}

export function hashDistance(a: string, b: string): number {
  let d = 0
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16)
    while (x) { d += x & 1; x >>= 1 }
  }
  return d
}

export const IMPORT_TAG = 'att fylla i'
