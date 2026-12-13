import type { Verdict } from '../../lib/radar'

export const VERDICT: Record<Verdict, { label: string; color: string; rot: number; line: string }> = {
  'köp': { label: 'Köp', color: 'var(--v-kop)', rot: -8, line: 'Den gör garderoben bättre.' },
  'vänta': { label: 'Vänta', color: 'var(--v-vanta)', rot: 5, line: 'Inte än. Låt den ligga kvar.' },
  'skippa': { label: 'Skippa', color: 'var(--v-skippa)', rot: -4, line: 'Du klarar dig utan den.' },
}
