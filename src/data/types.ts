export type Category = 'expressway' | 'hsr' | 'metro' | 'rail' | 'airport' | 'bridge' | 'port'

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

/** Colours are never the only signal: every category also has its own icon and text label. */
export const CATEGORY_META: Record<
  Category,
  { label: string; short: string; color: string }
> = {
  expressway: { label: 'Expressways', short: 'Expressways', color: '#f0b429' },
  hsr: { label: 'Bullet Train', short: 'Bullet Train', color: '#3ee0ff' },
  metro: { label: 'Metro', short: 'Metro', color: '#3dffa8' },
  rail: { label: 'Rail & RRTS', short: 'Rail & RRTS', color: '#ff8a65' },
  airport: { label: 'Airports', short: 'Airports', color: '#c084fc' },
  bridge: { label: 'Bridges', short: 'Bridges', color: '#f472b6' },
  port: { label: 'Ports', short: 'Ports', color: '#a5b4fc' },
}

export const CATEGORY_ORDER: Category[] = ['expressway', 'hsr', 'metro', 'rail', 'airport', 'bridge', 'port']

/**
 * Finer project stage than the four map statuses. "Delayed" is not a stage: it is derived only
 * when both an original and a later target are sourced (see lib/insights).
 */
export type Stage =
  | 'proposed'
  | 'approved'
  | 'tendering'
  | 'under-construction'
  | 'partially-operational'
  | 'operational'
  | 'cancelled'

export const STAGE_LABEL: Record<Stage, string> = {
  proposed: 'Proposed',
  approved: 'Approved',
  tendering: 'Tendering',
  'under-construction': 'Under construction',
  'partially-operational': 'Partially operational',
  operational: 'Operational',
  cancelled: 'Cancelled',
}

export interface SourceRef {
  /** Short id used by costs, milestones and targets in the same record. */
  id: string
  label: string
  publisher: string
  url: string
  /** Date the source was published (or read, for undated pages), YYYY-MM-DD. */
  published: string
  /** Government, agency, public broadcaster or lender publication. */
  official: boolean
}

export interface CostFigure {
  crore: number
  /** approved = stated by a government body at sanction; revised/reported = later or news figure. */
  kind: 'approved' | 'revised' | 'reported'
  note: string
  source: string
  /** True when the figure covers only part of the project (one section) or a wider programme. */
  partialScope?: boolean
}

/** Dates are YYYY, YYYY-MM or YYYY-MM-DD. */
export interface Milestone {
  date: string
  /** actual = it happened; target = a stated deadline, never shown as fact. */
  kind: 'actual' | 'target'
  label: string
  source: string
}

export interface TargetRecord {
  text: string
  year: number
  source: string
  /** Date the target was stated or reported, YYYY-MM-DD. */
  stated: string
}

export interface ProjectRecord {
  authority: string
  stage: Stage
  costs: CostFigure[]
  /** Earliest documented completion target. */
  originalTarget?: TargetRecord
  /** Most recent documented completion target. */
  latestTarget?: TargetRecord
  milestones: Milestone[]
  delayReason?: { text: string; source: string }
  /** How the before/after journey times were sourced. */
  travelTime: { basis: 'official' | 'reported' | 'estimate'; source?: string; note?: string }
  sources: SourceRef[]
  /** YYYY-MM-DD */
  lastVerified: string
  confidence: 'high' | 'medium' | 'low'
  limitations: string[]
}

export const STATUS_ORDER: Status[] = [
  'Under Construction',
  'Partially Open',
  'Operational',
  'Planned',
]
