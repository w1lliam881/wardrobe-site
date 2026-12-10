import type { Rating } from '../../lib/types'

/** Validated as a categorical set (lightness, chroma, CVD, contrast) – also used in the Insikter calendar. */
export const RATING_STYLE: Record<Rating, { label: string; color: string; rot: number }> = {
  love: { label: 'Klockren', color: '#d9621a', rot: -7 },
  ok: { label: 'Helt okej', color: '#3d77b8', rot: 4 },
  meh: { label: 'Inte igen', color: '#8c7a1c', rot: -3 },
}
