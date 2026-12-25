import type { LatLngBoundsExpression } from 'leaflet'
import type { Status } from '../data/types'

/**
 * First view: India fills the screen. The far north-east is one pan away
 * (maxBounds below still allows it); fitting to 97°E left the tracked
 * projects small in the western half with Kabul-to-Bangkok around them.
 */
export const INDIA_FIT: LatLngBoundsExpression = [
  [7.8, 68.4],
  [35.4, 90.5],
]

/** Panning stays around India; nobody needs to drag to the Pacific. */
export const INDIA_MAX_BOUNDS: LatLngBoundsExpression = [
  [4.5, 64],
  [39, 99],
]

/** Search results are only framed on the map when there are few enough to be useful. */
export const SEARCH_FIT_MAX = 12

/** Solid = open, dashed = being built, dotted = planned. */
export function dashFor(status: Status): string | undefined {
  if (status === 'Under Construction') return '10 7'
  if (status === 'Planned') return '2 8'
  return undefined
}
