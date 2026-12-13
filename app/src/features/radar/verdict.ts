import type { Verdict } from '../../lib/radar'

export const VERDICT: Record<Verdict, { label: string; color: string; rot: number; line: string }> = {
  'köp': { label: 'Köp', color: '#4a8563', rot: -8, line: 'Den gör garderoben bättre.' },
  'vänta': { label: 'Vänta', color: '#a07a1f', rot: 5, line: 'Inte än. Låt den ligga kvar.' },
  'skippa': { label: 'Skippa', color: '#c4561a', rot: -4, line: 'Du klarar dig utan den.' },
}
