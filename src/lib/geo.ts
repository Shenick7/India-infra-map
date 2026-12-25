import type { LatLng } from '../data/types'

const EARTH_KM = 6371

export function toRad(deg: number): number {
  return (deg * Math.PI) / 180
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b[0] - a[0])
  const dLng = toRad(b[1] - a[1])
  const lat1 = toRad(a[0])
  const lat2 = toRad(b[0])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

function closestPointOnSegment(p: LatLng, a: LatLng, b: LatLng): LatLng {
  const ax = a[1]
  const ay = a[0]
  const bx = b[1]
  const by = b[0]
  const px = p[1]
  const py = p[0]
  const dx = bx - ax
  const dy = by - ay
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return a
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
  return [ay + t * dy, ax + t * dx]
}

export function distanceToCorridorKm(point: LatLng, waypoints: LatLng[]): number {
  if (waypoints.length === 0) return Number.POSITIVE_INFINITY
  if (waypoints.length === 1) return haversineKm(point, waypoints[0])
  let min = Number.POSITIVE_INFINITY
  for (let i = 0; i < waypoints.length - 1; i += 1) {
    const closest = closestPointOnSegment(point, waypoints[i], waypoints[i + 1])
    min = Math.min(min, haversineKm(point, closest))
  }
  return min
}

export function centroid(waypoints: LatLng[]): LatLng {
  if (waypoints.length === 0) return [22.5, 79]
  const sum = waypoints.reduce(
    (acc, [lat, lng]) => [acc[0] + lat, acc[1] + lng] as LatLng,
    [0, 0] as LatLng,
  )
  return [sum[0] / waypoints.length, sum[1] / waypoints.length]
}

export function boundsOf(waypoints: LatLng[]): [LatLng, LatLng] {
  const lats = waypoints.map((p) => p[0])
  const lngs = waypoints.map((p) => p[1])
  return [
    [Math.min(...lats), Math.min(...lngs)],
    [Math.max(...lats), Math.max(...lngs)],
  ]
}

export const INDIA_BOUNDS = {
  minLat: 6,
  maxLat: 37.6,
  minLng: 68,
  maxLng: 97.5,
}

export function inIndiaBounds([lat, lng]: LatLng): boolean {
  return (
    lat >= INDIA_BOUNDS.minLat &&
    lat <= INDIA_BOUNDS.maxLat &&
    lng >= INDIA_BOUNDS.minLng &&
    lng <= INDIA_BOUNDS.maxLng
  )
}
