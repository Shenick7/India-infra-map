/** Shape of the compiled transit data in src/data/transit/<feed>.json (see scripts/transit). */

export type RawRow = Record<string, string>

export interface FeedSourceInfo {
  requestedUrl?: string
  finalUrl?: string
  fetchedAt: string
  httpLastModified?: string
  bytes?: number
  sha256?: string
  resource?: { name?: string; created?: string; lastModified?: string; description?: string }
  lastAttempt?: { at: string; error: string }
}

export interface CompiledService {
  id: string
  /** Monday to Sunday, from calendar.txt. All false when the service only runs on listed dates. */
  days: boolean[]
  start: string | null
  end: string | null
  added: string[]
  removed: string[]
}

export interface CompiledStop {
  id: string
  code?: string
  name: string
  lat: number | null
  lon: number | null
  parent?: string
  locationType?: string
  wheelchair?: string
  /** Stop name in other languages, from translations.txt, keyed by language code. */
  names?: Record<string, string>
  raw: RawRow
}

export interface FrequencyWindow {
  start: number
  end: number
  headway: number
  /** GTFS exact_times: true means trips leave exactly on the headway; false means "about every". */
  exact: boolean
}

export interface CompiledTrip {
  id?: string
  service: number
  /** Departure from the first stop, seconds after midnight of the service day (can pass 24:00). */
  start: number
  /** Departure offsets from the first stop when they differ from the pattern's (exact feeds only). */
  offsets?: (number | null)[]
  headsign?: string
  shortName?: string
  freq?: FrequencyWindow[]
}

export interface CompiledPattern {
  direction: string | null
  headsign: string | null
  /** Indexes into CompiledFeed.stops, in travel order. */
  stops: number[]
  /**
   * Seconds from the first stop's departure to each stop's departure (arrival at the last stop).
   * Exact feeds: the offsets most trips use. Bus feeds: the median across trips. null when the
   * operator left the time blank for that stop.
   */
  offsets: (number | null)[]
  offsetsKind: 'exact' | 'median'
  trips: CompiledTrip[]
  /** Shortest and longest end-to-end time across trips, in seconds. */
  runMin: number | null
  runMax: number | null
  /** Simplified line from shapes.txt, [lat, lon]. Absent when the feed has no shapes. */
  shape?: [number, number][]
}

export interface CompiledRoute {
  id: string
  shortName: string
  longName: string
  type: number
  color?: string
  textColor?: string
  agencyId?: string
  desc?: string
  url?: string
  raw: RawRow
  patterns: CompiledPattern[]
}

export interface CompiledFeed {
  v: 1
  id: string
  compiledFrom: string
  source: FeedSourceInfo
  files: { name: string; rows: number }[]
  feedInfo: RawRow | null
  agencies: RawRow[]
  services: CompiledService[]
  validity: { start: string | null; end: string | null }
  exactTimes: boolean
  routes: CompiledRoute[]
  stops: CompiledStop[]
  fares: { attributes: RawRow[]; rules: RawRow[]; rulesTotal: number }
}
