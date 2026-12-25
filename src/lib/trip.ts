import { CITIES } from '../data/cities'
import type { LatLng, Project } from '../data/types'
import { formatHours, hasTimeComparison, hoursSaved } from './filters'
import { distanceToCorridorKm } from './geo'
import { CREDIT, SITE_URL } from './share'

export interface TripPlace {
  id: string
  name: string
  lat: number
  lng: number
  aliases: string[]
}

const EXTRA_PLACES: TripPlace[] = [
  { id: 'surat', name: 'Surat', lat: 21.1702, lng: 72.8311, aliases: ['surat'] },
  { id: 'nagpur', name: 'Nagpur', lat: 21.1458, lng: 79.0882, aliases: ['nagpur'] },
  { id: 'varanasi', name: 'Varanasi', lat: 25.3176, lng: 82.9739, aliases: ['varanasi', 'banaras'] },
  { id: 'dehradun', name: 'Dehradun', lat: 30.3165, lng: 78.0322, aliases: ['dehradun'] },
  { id: 'mysuru', name: 'Mysuru', lat: 12.2958, lng: 76.6394, aliases: ['mysuru', 'mysore'] },
  { id: 'prayagraj', name: 'Prayagraj', lat: 25.4358, lng: 81.8463, aliases: ['prayagraj', 'allahabad'] },
  { id: 'meerut', name: 'Meerut', lat: 28.9845, lng: 77.7064, aliases: ['meerut'] },
  { id: 'vadodara', name: 'Vadodara', lat: 22.3072, lng: 73.1812, aliases: ['vadodara', 'baroda'] },
  { id: 'nashik', name: 'Nashik', lat: 19.9975, lng: 73.7898, aliases: ['nashik'] },
  { id: 'amritsar', name: 'Amritsar', lat: 31.634, lng: 74.8723, aliases: ['amritsar'] },
  { id: 'jamnagar', name: 'Jamnagar', lat: 22.4707, lng: 70.0577, aliases: ['jamnagar'] },
  { id: 'srinagar', name: 'Srinagar', lat: 34.0837, lng: 74.7973, aliases: ['srinagar', 'kashmir'] },
  { id: 'katra', name: 'Katra / Jammu', lat: 32.9916, lng: 74.9319, aliases: ['katra', 'jammu'] },
  { id: 'tirupati', name: 'Tirupati', lat: 13.6288, lng: 79.4192, aliases: ['tirupati'] },
]

export const TRIP_PLACES: TripPlace[] = [
  ...CITIES.map((c) => ({ id: c.id, name: c.name, lat: c.lat, lng: c.lng, aliases: c.aliases })),
  ...EXTRA_PLACES,
]

export const POPULAR_TRIPS: Array<{ fromId: string; toId: string; label: string }> = [
  { fromId: 'mumbai', toId: 'ahmedabad', label: 'Mumbai → Ahmedabad' },
  { fromId: 'delhi', toId: 'mumbai', label: 'Delhi → Mumbai' },
  { fromId: 'bengaluru', toId: 'chennai', label: 'Bengaluru → Chennai' },
  { fromId: 'delhi', toId: 'dehradun', label: 'Delhi → Dehradun' },
  { fromId: 'mumbai', toId: 'nagpur', label: 'Mumbai → Nagpur' },
  { fromId: 'mumbai', toId: 'hyderabad', label: 'Mumbai → Hyderabad' },
]

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function hasWholePhrase(haystack: string, needle: string): boolean {
  if (!needle) return false
  return ` ${haystack} `.includes(` ${needle} `)
}

function projectTouchesPlace(project: Project, place: TripPlace): boolean {
  const names = [place.name, ...place.aliases].map(normalize).filter(Boolean)
  const fields = [...project.keyCities, ...project.stops].map(normalize)
  const textHit = fields.some((field) => names.some((name) => hasWholePhrase(field, name)))
  if (textHit) return true
  const radius = project.category === 'expressway' || project.category === 'hsr' ? 45 : 22
  const point: LatLng = [place.lat, place.lng]
  const lines = project.segments ?? [project.waypoints]
  return lines.some((line) => distanceToCorridorKm(point, line) <= radius)
}

export interface TripResult {
  from: TripPlace
  to: TripPlace
  matches: Project[]
  bestTimeSaver: Project | null
  maxHoursSaved: number
}

export function checkTrip(projects: Project[], fromId: string, toId: string): TripResult | null {
  if (!fromId || !toId || fromId === toId) return null
  const from = TRIP_PLACES.find((p) => p.id === fromId)
  const to = TRIP_PLACES.find((p) => p.id === toId)
  if (!from || !to) return null

  const matches = projects
    .filter((project) => projectTouchesPlace(project, from) && projectTouchesPlace(project, to))
    .sort((a, b) => hoursSaved(b) - hoursSaved(a) || a.name.localeCompare(b.name))

  const bestTimeSaver = matches.find((p) => hasTimeComparison(p) && hoursSaved(p) > 0) ?? null
  return {
    from,
    to,
    matches,
    bestTimeSaver,
    maxHoursSaved: bestTimeSaver ? hoursSaved(bestTimeSaver) : 0,
  }
}

export function formatTripShareText(result: TripResult): string {
  const lines = [`${result.from.name} → ${result.to.name} on India Infra Map`]
  if (result.matches.length === 0) {
    lines.push('No direct flagship corridor in the current dataset yet.')
  } else {
    lines.push(
      `${result.matches.length} flagship corridor${result.matches.length === 1 ? '' : 's'} on this route:`,
    )
    for (const p of result.matches.slice(0, 3)) {
      const save = hasTimeComparison(p)
        ? ` · ${formatHours(p.travelTimeBeforeHours ?? 0)} → ${formatHours(p.travelTimeAfterHours ?? 0)} (saves ${formatHours(hoursSaved(p))})`
        : ''
      lines.push(`• ${p.shortName} (${p.status})${save}`)
    }
  }
  lines.push('', SITE_URL, CREDIT)
  return lines.join('\n')
}
