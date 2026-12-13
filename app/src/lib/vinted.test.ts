import { describe, expect, it } from 'vitest'
import { conditionFrom, guessFromText, parseVintedLink } from './vinted'

describe('parseVintedLink', () => {
  it('finds the item link in text shared from the app', () => {
    const l = parseVintedLink('Kolla in det här på Vinted! https://www.vinted.se/items/5123456789-nudie-jeans-grim-tim-svart?referrer=catalog')
    expect(l).toMatchObject({ id: '5123456789', host: 'www.vinted.se', slugText: 'nudie jeans grim tim svart' })
    expect(l!.url).toBe('https://www.vinted.se/items/5123456789-nudie-jeans-grim-tim-svart')
  })
  it('accepts other Vinted countries and links without a slug', () => {
    expect(parseVintedLink('vinted.fr/items/42')?.id).toBe('42')
  })
  it('rejects other sites and non-item pages', () => {
    expect(parseVintedLink('https://evil.example/items/1')).toBeNull()
    expect(parseVintedLink('https://www.vinted.se/member/1')).toBeNull()
    expect(parseVintedLink('https://vinted.se.evil.com/items/1')).toBeNull()
  })
})

describe('guessFromText', () => {
  it('guesses brand, category and colour from a title', () => {
    expect(guessFromText('nudie jeans grim tim svart')).toMatchObject({ brand: 'Nudie Jeans', category: 'Jeans', colors: ['Svart'] })
    expect(guessFromText('Arket overshirt i ull olive')).toMatchObject({ brand: 'Arket', category: 'Skjortor', colors: ['Grön'], model: 'Overshirt i ull olive' })
    expect(guessFromText('Red Wing Iron Ranger boots')).toMatchObject({ brand: 'Red Wing', category: 'Skor' })
  })
  it('prefers brands already in the wardrobe', () => {
    expect(guessFromText('Fjällmark arbetsjacka brun', ['Fjällmark']).brand).toBe('Fjällmark')
  })
  it('does not match words inside other words', () => {
    expect(guessFromText('Stickad kofta').category).toBe('Tröjor')
    expect(guessFromText('Topplock').category).toBeNull()
  })
})

describe('conditionFrom', () => {
  it('maps Vinted conditions', () => {
    expect(conditionFrom('Ny med prislapp')).toBe('Ny')
    expect(conditionFrom('Mycket bra')).toBe('Mycket bra')
    expect(conditionFrom('Bra')).toBe('Bra')
    expect(conditionFrom('Tillfredsställande')).toBe('Sliten')
    expect(conditionFrom('Very good')).toBe('Mycket bra')
  })
})
