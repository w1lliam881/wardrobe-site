import { COLORS } from './types'

const RGB = COLORS.map(c => ({ name: c.name, r: parseInt(c.hex.slice(1, 3), 16), g: parseInt(c.hex.slice(3, 5), 16), b: parseInt(c.hex.slice(5, 7), 16) }))

/** Closest wardrobe colour name for a pixel (perceptually weighted RGB distance). */
export function nearestColor(r: number, g: number, b: number): string {
  let best = RGB[0].name, bd = Infinity
  for (const c of RGB) {
    const rm = (r + c.r) / 2
    const d = (2 + rm / 256) * (r - c.r) ** 2 + 4 * (g - c.g) ** 2 + (2 + (255 - rm) / 256) * (b - c.b) ** 2
    if (d < bd) { bd = d; best = c.name }
  }
  return best
}

/** Dominant wardrobe colours in RGBA pixel data, most common first (at least 6 % of the pixels each, max 4). */
export function paletteFromPixels(data: Uint8ClampedArray | number[]): string[] {
  const counts = new Map<string, number>()
  let total = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const n = nearestColor(data[i], data[i + 1], data[i + 2])
    counts.set(n, (counts.get(n) ?? 0) + 1)
    total++
  }
  return [...counts.entries()].filter(([, n]) => n / total >= 0.06).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c]) => c)
}

export async function extractPalette(blob: Blob): Promise<string[]> {
  const bmp = await createImageBitmap(blob)
  const s = 48
  const canvas = document.createElement('canvas')
  canvas.width = s; canvas.height = s
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bmp, 0, 0, s, s)
  bmp.close()
  return paletteFromPixels(ctx.getImageData(0, 0, s, s).data)
}

export const hexOf = (name: string) => COLORS.find(c => c.name === name)?.hex ?? '#8d8a85'
