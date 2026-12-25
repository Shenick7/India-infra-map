export type Category = 'expressway' | 'hsr' | 'metro' | 'airport'

export type Status =
  | 'Operational'
  | 'Partially Open'
  | 'Under Construction'
  | 'Planned'

export type YearFilter = 'all' | 'open' | '2027' | '2028+'

export type LatLng = [number, number]

export interface Source {
  label: string
  url: string
}

export interface Project {
  id: string
  name: string
  shortName: string
  category: Category
  status: Status
  plannedTag?: 'Planned / DPR'
  /** Only set when a figure is official (100 for operational projects). null = no official % published. */
  completionPct: number | null
  asOf: string
  expectedOpening: string
  openingYear: number | null
  lengthKm?: number
  capacity?: string
  /** null when no official or well-reported figure was found. */
  estimatedCostCrore: number | null
  states: string[]
  keyCities: string[]
  stops: string[]
  /** Before/after times are only set when a like-for-like, sourced comparison exists. */
  travelTimeBefore?: string
  travelTimeAfter?: string
  travelTimeBeforeHours?: number
  travelTimeAfterHours?: number
  highlights: string[]
  sourceAgency: string
  sources?: Source[]
  /** Overrides the category label in share text, e.g. "Bridge". */
  typeLabel?: string
  waypoints: LatLng[]
  /** Separate lines to draw when one project has several corridors. */
  segments?: LatLng[][]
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
  hsr: { label: 'Bullet Train', short: 'Bullet train', color: '#3ee0ff' },
  metro: { label: 'Metro', short: 'Metro', color: '#3dffa8' },
  airport: { label: 'Airports & Bridges', short: 'Airport', color: '#c084fc' },
}

export const STATUS_ORDER: Status[] = [
  'Under Construction',
  'Partially Open',
  'Operational',
  'Planned',
]
