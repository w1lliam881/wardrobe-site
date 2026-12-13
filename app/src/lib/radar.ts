import { colorPairScore, suggestOutfits } from './stylist/engine'
import { slotOf } from './outfits'
import { costOf, type BudgetState } from './budget'
import type { Item, Outfit, RadarItem, WearLog } from './types'

export type Verdict = 'köp' | 'vänta' | 'skippa'

export interface Evaluation {
  verdict: Verdict
  score: number
  newCombos: number
  partners: string[]
  duplicates: string[]
  fillsGap: boolean
  estCpw: number | null
  daysOnRadar: number
  /** Price incl. fees and shipping, and what is left of the month's budget after buying. */
  cost: number | null
  budgetAfter: number | null
  reasons: string[]
}

const SLOT_NAME = { outer: 'ytterplagg', top: 'överdelar', bottom: 'underdelar', shoes: 'skor', acc: 'accessoarer' } as const
const lc = (s: string) => s.toLocaleLowerCase('sv-SE')
const days = (a: string, b: string) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a.slice(0, 10))) / 86400000))

export function toItem(r: RadarItem): Item {
  return {
    id: `radar:${r.id}`, catalogNo: 0, brand: r.brand, model: r.model || r.brand || 'Spaningen', category: r.category, size: '', colors: r.colors,
    fit: null, condition: 'Ny', purchasePrice: r.price, resaleValue: null, purchaseDate: null, tags: [], notes: '', imageId: r.imageId,
    createdAt: r.createdAt, updatedAt: r.updatedAt, deletedAt: null,
  }
}

/** An honest buy/wait/skip verdict for a possible purchase, computed from the wardrobe the person already owns. */
export function evaluateCandidate({ candidate, items: all, wearLogs, outfits, today, budget = null }: { candidate: RadarItem; items: Item[]; wearLogs: WearLog[]; outfits: Outfit[]; today: string; budget?: BudgetState | null }): Evaluation {
  const items = all.filter(i => i.deletedAt === null)
  const me = toItem(candidate)
  const slot = slotOf(candidate.category)
  const color = candidate.colors[0] ?? 'Grå'
  const reasons: string[] = []
  let score = 0

  const fillsGap = items.length > 0 && !items.some(i => slotOf(i.category) === slot)
  if (fillsGap) { score += 3; reasons.push(`Du äger inga ${SLOT_NAME[slot]} alls – den fyller en riktig lucka.`) }

  const good = suggestOutfits({ items: [...items, me], wearLogs: [], outfits, occasion: null, season: null, today, mustInclude: me.id, limit: 400 })
    .filter(s => s.harmony >= 0.8)
  const partners = [...new Set(good.flatMap(s => s.itemIds).filter(id => id !== me.id))]
  const newCombos = good.length
  score += Math.min(newCombos / 4, 2.5)
  if (newCombos >= 8) reasons.push(`Går ihop med ${partners.length} av dina plagg – ${newCombos} nya kombinationer.`)
  else if (newCombos > 0) reasons.push(`Ger ${newCombos} ${newCombos === 1 ? 'ny kombination' : 'nya kombinationer'} med det du redan har.`)
  else if (items.length > 0 && !fillsGap) reasons.push('Hittar inget i garderoben den passar riktigt bra med.')

  const duplicates = items.filter(i => i.category === candidate.category && (i.colors[0] ?? 'Grå') === color).map(i => i.id)
  if (duplicates.length) {
    score -= Math.min(2.5 * duplicates.length, 4)
    const d = items.find(i => i.id === duplicates[0])!
    reasons.push(duplicates.length === 1 ? `Du har redan ${d.model} – ${lc(color)} ${lc(candidate.category)} är täckt.` : `Du har redan ${duplicates.length} ${lc(color)}a ${lc(candidate.category)}.`)
  }

  const primaries = items.map(i => i.colors[0]).filter(Boolean)
  if (primaries.length >= 3) {
    const fit = primaries.reduce((s, c) => s + colorPairScore(color, c), 0) / primaries.length
    if (fit < 0.6) { score -= 1; reasons.push(`${color} krockar med mycket av det du har.`) }
  }

  const same = items.filter(i => i.category === candidate.category && i.purchasePrice)
  if (candidate.price && same.length) {
    const avg = same.reduce((s, i) => s + i.purchasePrice!, 0) / same.length
    if (candidate.price > avg * 1.6) { score -= 0.5; reasons.push(`Dyrare än du brukar lägga på ${lc(candidate.category)} (snitt ${Math.round(avg)} kr).`) }
  }

  // Estimate: how often items in the same slot get worn per year, on average.
  const counts = new Map<string, number>()
  for (const l of wearLogs) if (!l.deletedAt) counts.set(l.itemId, (counts.get(l.itemId) ?? 0) + 1)
  const peers = items.filter(i => slotOf(i.category) === slot)
  const perYear = peers.length
    ? peers.reduce((s, i) => s + (counts.get(i.id) ?? 0) * 365 / Math.max(30, days(i.createdAt, today)), 0) / peers.length
    : 30
  const estCpw = costOf(candidate) ? Math.round(costOf(candidate)! / Math.max(4, perYear)) : null

  if (candidate.condition === 'Sliten') { score -= 0.5; reasons.push('Skicket är slitet enligt annonsen – kolla bilderna noga.') }

  const cost = costOf(candidate)
  let budgetAfter: number | null = null
  let overBudget = false
  if (budget && cost != null) {
    budgetAfter = budget.left - cost
    if (budgetAfter < 0) {
      overBudget = true
      score -= budgetAfter < -budget.monthly * 0.5 ? 3 : 1.5
      reasons.unshift(budget.left <= 0
        ? `Budgeten för ${budget.month} är redan slut.`
        : `Spräcker budgeten för ${budget.month}: ${Math.round(budget.left)} kr kvar, den kostar ${cost} kr.`)
    }
  }

  const daysOnRadar = days(candidate.createdAt, today)
  if (daysOnRadar >= 14 && score > 0) { score += 0.5; reasons.push(`Du har velat ha den i ${daysOnRadar} dagar – det är inget impulsköp.`) }

  let verdict: Verdict = score >= 2.5 ? 'köp' : score <= 0 ? 'skippa' : 'vänta'
  // Second-hand listings sell fast, so they skip the cooling-off rule (the budget rule still applies).
  if (verdict === 'köp' && daysOnRadar < 3 && !fillsGap && candidate.source !== 'vinted') { verdict = 'vänta'; reasons.push('Ny på radarn. Sov på saken ett par dagar.') }
  if (verdict === 'köp' && overBudget) verdict = 'vänta'
  if (budget && budgetAfter != null && budgetAfter >= 0 && verdict !== 'skippa') reasons.push(`Ryms i budgeten – ${Math.round(budgetAfter)} kr kvar i ${budget.month} efter köpet.`)
  if (items.length === 0) { verdict = 'vänta'; reasons.splice(0, reasons.length, 'Lägg in din garderob först, så kan den bedömas på riktigt.') }
  return { verdict, score, newCombos, partners, duplicates, fillsGap, estCpw, daysOnRadar, cost, budgetAfter, reasons: reasons.slice(0, 5) }
}
