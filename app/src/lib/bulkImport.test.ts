import { describe, expect, it } from 'vitest'
import { averageHash, baseKey, guessFromFileName, hashDistance, isImageEntry, pickOnePerPhoto } from './bulkImport'

describe('bulk import', () => {
  it('skips junk entries', () => {
    expect(isImageEntry('__MACOSX/bilder/._jacka.png')).toBe(false)
    expect(isImageEntry('bilder/.DS_Store')).toBe(false)
    expect(isImageEntry('bilder/')).toBe(false)
    expect(isImageEntry('bilder/notes.txt')).toBe(false)
    expect(isImageEntry('bilder/Jacka.JPG')).toBe(true)
  })

  it('keeps one file per photo, preferring PNG', () => {
    const r = pickOnePerPhoto(['png/jacka.png', 'jpg/jacka.jpg', 'jpg/byxa.jpg', 'png/Byxa (1).png', 'jpg/skor.jpeg', '__MACOSX/png/._jacka.png'])
    expect(r.keep).toEqual(['png/jacka.png', 'png/Byxa (1).png', 'jpg/skor.jpeg'])
    expect(r.skipped).toBe(2)
    expect(baseKey('a/Brun_Mocka-jacka (2).PNG')).toBe('brun mocka jacka')
  })

  it('reads what it can from file names', () => {
    expect(guessFromFileName('IMG_4821.jpg', 3)).toEqual({ brand: '', model: 'Plagg 3', category: 'Överdelar', colors: [] })
    const g = guessFromFileName('x/Nudie_Jeans_svarta_jeans.png', 1, ['Nudie Jeans'])
    expect(g.brand).toBe('Nudie Jeans')
    expect(g.category).toBe('Jeans')
    expect(guessFromFileName('Brun mockajacka.png', 1).category).toBe('Jackor')
    expect(guessFromFileName('vit tshirt.png', 1).category).not.toBe('Jackor')
  })

  it('hashes near-identical images close together', () => {
    const a = Array.from({ length: 64 }, (_, i) => (i % 9) * 20)
    const b = a.map(v => v + 2)
    const c = a.map(v => 200 - v)
    expect(hashDistance(averageHash(a), averageHash(b))).toBeLessThanOrEqual(2)
    expect(hashDistance(averageHash(a), averageHash(c))).toBeGreaterThan(20)
  })
})
