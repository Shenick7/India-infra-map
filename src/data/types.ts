export type Category = 'expressway' | 'hsr' | 'metro' | 'airport'

export type Status =
  | 'Operational'
  | 'Partially Open'
  | 'Under Construction'
  | 'Planned'

export type YearFilter = 'all' | 'open' | '2026' | '2027' | '2028+'

export type LatLng = [number, number]

export interface Project {
  id: string
  name: string
  shortName: string
  category: Category
  status: Status
  plannedTag?: 'Planned / DPR'
  completionPct: number
  asOf: string
  expectedOpening: string
  openingYear: number | null
  lengthKm?: number
  capacity?: string
  estimatedCostCrore: number
  states: string[]
  keyCities: string[]
  stops: string[]
  travelTimeBefore: string
  travelTimeAfter: string
  travelTimeBeforeHours: number
  travelTimeAfterHours: number
  highlights: string[]
  sourceAgency: string
  waypoints: LatLng[]
  pin: LatLng
}

export interface City {
  id: string
  name: string
  lat: number
  lng: number
  zoom: number
  aliases: string[]
}

export const CATEGORY_META: Record<
  Category,
  { label: string; short: string; color: string }
> = {
  expressway: { label: 'Expressways', short: 'Expressway', color: '#f0b429' },
  hsr: { label: 'Bullet Train', short: 'HSR', color: '#3ee0ff' },
  metro: { label: 'Metro', short: 'Metro', color: '#3dffa8' },
  airport: { label: 'Airports & Bridges', short: 'Airport', color: '#c084fc' },
}

export const STATUS_ORDER: Status[] = [
  'Under Construction',
  'Partially Open',
  'Operational',
  'Planned',
]
