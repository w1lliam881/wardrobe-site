export class ImageError extends Error {}

async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file)
  } catch {
    throw new ImageError('Bilden kunde inte läsas. Prova JPG, PNG eller WebP (på iPhone: välj "Mest kompatibel" under Kamera › Format).')
  }
}

async function resize(bmp: ImageBitmap, max: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale)
  const h = Math.round(bmp.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bmp, 0, 0, w, h)
  const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/webp', quality))
  if (blob && blob.type === 'image/webp') return blob
  // Safari < 17 may not encode WebP: fall back to JPEG
  const jpg = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', quality))
  if (!jpg) throw new ImageError('Bilden kunde inte komprimeras.')
  return jpg
}

export async function processImage(file: Blob): Promise<{ full: Blob; thumb: Blob }> {
  if (file.size > 40 * 1024 * 1024) throw new ImageError('Bilden är för stor (max 40 MB).')
  const bmp = await decode(file)
  try {
    return { full: await resize(bmp, 1600, 0.85), thumb: await resize(bmp, 480, 0.8) }
  } finally {
    bmp.close()
  }
}
