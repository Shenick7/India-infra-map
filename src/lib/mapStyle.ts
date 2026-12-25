import type { LatLngBounds, LatLngBoundsExpression } from 'leaflet'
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

/**
 * Areas where Esri's street tiles draw their own border view (Line of Control, Aksai Chin,
 * the China border in Arunachal). The map never shows Esri's street tiles over them.
 * [south, west, north, east]
 */
export const BORDER_ZONES: [number, number, number, number][] = [
  [31.8, 72.0, 37.5, 80.8], // Jammu and Kashmir, Ladakh, Aksai Chin
  [26.4, 91.4, 29.6, 97.6], // Arunachal Pradesh
  [23.4, 67.8, 24.6, 69.4], // Sir Creek
]

/** Street-level tiles from zoom 9, and never when the view touches a border zone. */
export const DETAIL_MIN_ZOOM = 9

type BoundsLike = Pick<LatLngBounds, 'getSouth' | 'getWest' | 'getNorth' | 'getEast'>

export function touchesBorderZone(bounds: BoundsLike): boolean {
  return BORDER_ZONES.some(
    ([s, w, n, e]) => bounds.getSouth() <= n && bounds.getNorth() >= s && bounds.getWest() <= e && bounds.getEast() >= w,
  )
}

export function showDetailTiles(zoom: number, bounds: BoundsLike): boolean {
  return zoom >= DETAIL_MIN_ZOOM && !touchesBorderZone(bounds)
}
