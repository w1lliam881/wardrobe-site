import type { Rating } from '../../lib/types'

/** Theme-dependent (see index.css). Each set validated as a categorical set (lightness, chroma, CVD, contrast) – also used in the Insikter calendar. */
export const RATING_STYLE: Record<Rating, { label: string; color: string; rot: number }> = {
  love: { label: 'Klockren', color: 'var(--rate-love)', rot: -7 },
  ok: { label: 'Helt okej', color: 'var(--rate-ok)', rot: 4 },
  meh: { label: 'Inte igen', color: 'var(--rate-meh)', rot: -3 },
}
