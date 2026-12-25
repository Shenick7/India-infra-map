import type { LatLngBoundsExpression } from 'leaflet'
import type { Status } from '../data/types'

/** Whole of India, so the first view shows Kerala and the far south on phones too. */
export const INDIA_FIT: LatLngBoundsExpression = [
  [7.6, 68.6],
  [35.2, 97.0],
]

/** Search results are only framed on the map when there are few enough to be useful. */
export const SEARCH_FIT_MAX = 12

/** Solid = open, dashed = being built, dotted = planned. */
export function dashFor(status: Status): string | undefined {
  if (status === 'Under Construction') return '10 7'
  if (status === 'Planned') return '2 8'
  return undefined
}
