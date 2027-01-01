/**
 * Station ke paas: rules that turn the raw OpenStreetMap files (branch bb-data-raw: stations.json
 * and near.json, made by stations.ql and near.ql) into the trimmed file src/data/stationNearby.json.
 *
 * No imports, so scripts/station-ke-paas/trim.ts can run it directly with Node, and the pages and
 * tests can use the same functions.
 *
 * Honesty rules:
 * - Only what OpenStreetMap contributors mapped. Names are copied as tagged; nothing is added.
 * - Distances are straight lines between two map points (centre points for areas), never a
 *   walking route or a time.
 * - Stations tagged in OSM as under construction or proposed are left out, and so are networks
 *   that are not among the metro systems listed on the Transit side (see EXCLUDED_NETWORKS).
 */

// ---------------------------------------------------------------- raw OSM shapes

export interface OsmElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

export interface CityCentre {
  /** Transit city page id, e.g. "delhi". */
  city: string
  cityName: string
  near: [number, number]
}

// ---------------------------------------------------------------- trimmed file

export type PlaceKind =
  | 'hospital'
  | 'police'
  | 'bus'
  | 'rail'
  | 'airport'
  | 'post'
  | 'education'
  | 'library'
  | 'worship'
  | 'park'
  | 'shopping'
  | 'entertainment'
  | 'heritage'
  | 'sports'

/** Display order and labels. Only kinds the raw query fetched; see near.ql. */
export const KIND_ORDER: PlaceKind[] = [
  'hospital',
  'police',
  'bus',
  'rail',
  'airport',
  'post',
  'education',
  'library',
  'worship',
  'park',
  'shopping',
  'entertainment',
  'heritage',
  'sports',
]

export const KIND_LABEL: Record<PlaceKind, string> = {
  hospital: 'Hospitals',
  police: 'Police',
  bus: 'Bus stations',
  rail: 'Railway stations',
  airport: 'Airports',
  post: 'Post offices',
  education: 'Colleges and universities',
  library: 'Libraries',
  worship: 'Temples and places of worship',
  park: 'Parks',
  shopping: 'Malls and markets',
  entertainment: 'Cinemas and theatres',
  heritage: 'Sights and heritage',
  sports: 'Stadiums and sports',
}

export interface NearbyPlace {
  /** Kind. */
  k: PlaceKind
  /** Name exactly as tagged in OSM (the `name` tag). */
  n: string
  /** `name:en` where it is tagged and differs from `name`. */
  en?: string
  /** Straight-line distance from the station, metres, rounded to 10. */
  m: number
  /** OSM object, e.g. "w123" for way 123. */
  osm: string
  /** Religion tag for places of worship, as tagged. */
  r?: string
}

export interface NearbyStation {
  osm: string
  name: string
  en?: string
  network?: string
  lat: number
  lon: number
  places: NearbyPlace[]
  /** Places left out by the per-kind cap, counted by kind. */
  more?: Partial<Record<PlaceKind, number>>
}

export interface NearbyCity {
  id: string
  name: string
  stations: NearbyStation[]
}

export interface StationNearbyFile {
  osmBase: string
  fetched: string
  radiusM: number
  capPerKind: number
  licence: string
  rawFiles: string
  excluded: { reason: string; count: number }[]
  cities: NearbyCity[]
}

// ---------------------------------------------------------------- numbers

export const RADIUS_M = 600
export const CAP_PER_KIND = 5

/** Great-circle (straight-line) distance in metres between two [lat, lon] points. */
export function distanceM(a: [number, number], b: [number, number]): number {
  const R = 6371008.8
  const rad = Math.PI / 180
  const dLat = (b[0] - a[0]) * rad
  const dLon = (b[1] - a[1]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Metres rounded to the nearest 10, the precision the page shows. */
export function roundM(m: number): number {
  return Math.round(m / 10) * 10
}

export function pointOf(e: OsmElement): [number, number] | null {
  if (typeof e.lat === 'number' && typeof e.lon === 'number') return [e.lat, e.lon]
  if (e.center) return [e.center.lat, e.center.lon]
  return null
}

export function osmRef(e: Pick<OsmElement, 'type' | 'id'>): string {
  return `${e.type[0]}${e.id}`
}

/** "w123" → https://www.openstreetmap.org/way/123 */
export function osmUrl(ref: string): string {
  const type = ref[0] === 'n' ? 'node' : ref[0] === 'w' ? 'way' : 'relation'
  return `https://www.openstreetmap.org/${type}/${ref.slice(1)}`
}

// ---------------------------------------------------------------- places

export function classifyPlace(tags: Record<string, string>): PlaceKind | null {
  const a = tags.amenity
  if (a === 'hospital') return 'hospital'
  if (a === 'police') return 'police'
  if (a === 'bus_station') return 'bus'
  if (a === 'post_office') return 'post'
  if (a === 'university' || a === 'college') return 'education'
  if (a === 'library') return 'library'
  if (a === 'place_of_worship') return 'worship'
  if (a === 'marketplace') return 'shopping'
  if (a === 'cinema' || a === 'theatre') return 'entertainment'
  if (tags.railway === 'station' && tags.train === 'yes' && tags.subway !== 'yes' && tags.station !== 'subway') return 'rail'
  if (tags.aeroway === 'aerodrome') return 'airport'
  if (tags.shop === 'mall') return 'shopping'
  const l = tags.leisure
  if (l === 'park') return 'park'
  if (l === 'stadium') return 'sports'
  const t = tags.tourism
  if (t === 'attraction' || t === 'museum' || t === 'zoo' || t === 'viewpoint') return 'heritage'
  const h = tags.historic
  if (h === 'monument' || h === 'fort' || h === 'memorial' || h === 'castle') return 'heritage'
  return null
}

// ---------------------------------------------------------------- stations

/** OSM networks left out: not among the running metro systems listed on the Transit side, or not metro. */
export const EXCLUDED_NETWORKS = [
  'thane ring metro',
  'surat metro',
  'surat metro red line',
  'surat metro green line',
  'pune metro pink line',
  'ir',
  'mumbai suburban railway network',
]
export const EXCLUDED_OPERATORS = ['pmrda']

/** OSM network names that name one system without doubt, and the Transit city page they belong to. */
export const NETWORK_CITY: Record<string, string> = {
  'delhi metro': 'delhi',
  'delhi metro golden line': 'delhi',
  'rapid metro gurgaon': 'gurugram',
  'noida metro': 'noida',
  'meerut metro': 'meerut',
  'mumbai metro': 'mumbai',
  'mumbai metro line 2': 'mumbai',
  'navi mumbai metro': 'navi-mumbai',
  'namma metro': 'bengaluru',
  'chennai metro': 'chennai',
  'hyderabad metro': 'hyderabad',
  'kochi metro': 'kochi',
  'kochi metro pink line': 'kochi',
  'ahmedabad metro': 'ahmedabad',
  'pune metro': 'pune',
  'nagpur metro': 'nagpur',
  'jaipur metro': 'jaipur',
  'pink line (jaipur metro)': 'jaipur',
  'kolkata metro': 'kolkata',
  'lucknow metro': 'lucknow',
  'kanpur metro': 'kanpur',
  'agra metro': 'agra',
  'indore metro': 'indore',
  'indore metro - yellow line': 'indore',
}

const norm = (s: string | undefined) => (s ?? '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Station name for matching duplicates: no brackets, no "metro station" style endings. */
export function matchName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/\b(metro|railway|rly|station)\b/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
}

export type StationVerdict = { keep: true } | { keep: false; reason: string }

export function stationVerdict(tags: Record<string, string>): StationVerdict {
  if (!tags.name) return { keep: false, reason: 'No name in OSM' }
  const building = ['construction', 'construction:railway', 'proposed:railway', 'disused:railway', 'abandoned:railway'].some((k) => k in tags)
  if (building || tags.railway !== 'station') return { keep: false, reason: 'Tagged in OSM as under construction, proposed or closed' }
  if (tags.station === 'monorail' || tags.station === 'light_rail') return { keep: false, reason: 'Monorail or light rail, not a metro system listed on the Transit side' }
  if (EXCLUDED_NETWORKS.includes(norm(tags.network)) || EXCLUDED_OPERATORS.includes(norm(tags.operator)))
    return { keep: false, reason: 'Network not among the running metro systems listed on the Transit side' }
  return { keep: true }
}

interface Candidate {
  e: OsmElement
  tags: Record<string, string>
  pt: [number, number]
  city: string | null
  tagged: boolean
}

/** Nearest city centre within `maxKm`, or null. */
export function nearestCity(pt: [number, number], centres: CityCentre[], maxKm = 40): string | null {
  let best: string | null = null
  let bestM = maxKm * 1000
  for (const c of centres) {
    const d = distanceM(pt, c.near)
    if (d <= bestM) {
      bestM = d
      best = c.city
    }
  }
  return best
}

/**
 * Picks the stations to show and the city page each belongs to.
 * - A network tag that names one system decides the city.
 * - Otherwise the city of the nearest tagged station within 2 km, else the nearest city centre
 *   within 40 km.
 * - An untagged point within 150 m of a tagged station (an entrance, a duplicate or an interchange) is dropped;
 *   two stations in one city with the same name within 300 m are one station.
 */
export function pickStations(elements: OsmElement[], centres: CityCentre[]) {
  const excluded = new Map<string, number>()
  const drop = (reason: string) => excluded.set(reason, (excluded.get(reason) ?? 0) + 1)
  const cands: Candidate[] = []
  for (const e of elements) {
    const tags = e.tags ?? {}
    const pt = pointOf(e)
    const v = stationVerdict(tags)
    if (!v.keep) {
      drop(v.reason)
      continue
    }
    if (!pt) {
      drop('No location in OSM')
      continue
    }
    const city = NETWORK_CITY[norm(tags.network)] ?? null
    cands.push({ e, tags, pt, city, tagged: city !== null })
  }
  const tagged = cands.filter((c) => c.tagged)
  const kept: Candidate[] = [...tagged]
  for (const c of cands.filter((x) => !x.tagged)) {
    let near: Candidate | null = null
    let nearM = Infinity
    for (const t of tagged) {
      const d = distanceM(c.pt, t.pt)
      if (d < nearM) {
        nearM = d
        near = t
      }
    }
    if (near && nearM <= 150) {
      drop('Within 150 m of another mapped station (an entrance, a duplicate or an interchange)')
      continue
    }
    c.city = near && nearM <= 2000 ? near.city : nearestCity(c.pt, centres)
    if (!c.city) {
      drop('Not in a city with a metro listed on the Transit side')
      continue
    }
    kept.push(c)
  }
  // Merge same-name stations (one per line at an interchange, or node plus building).
  const out: Candidate[] = []
  const rank = (c: Candidate) => (c.tagged ? 0 : 1)
  for (const c of [...kept].sort((a, b) => rank(a) - rank(b) || a.e.id - b.e.id)) {
    const key = matchName(c.tags.name)
    const twin = out.find((o) => o.city === c.city && matchName(o.tags.name) === key && distanceM(o.pt, c.pt) <= 300)
    if (twin) {
      drop('Same station mapped more than once')
      continue
    }
    out.push(c)
  }
  return {
    stations: out.map((c) => ({ city: c.city as string, e: c.e, tags: c.tags, pt: c.pt })),
    excluded: [...excluded.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
  }
}

// ---------------------------------------------------------------- joining places to stations

export interface RawPlace {
  kind: PlaceKind
  name: string
  en?: string
  osm: string
  pt: [number, number]
  religion?: string
}

export function placesFrom(elements: OsmElement[], skip: Set<string>): RawPlace[] {
  const out: RawPlace[] = []
  for (const e of elements) {
    const tags = e.tags ?? {}
    const kind = classifyPlace(tags)
    const pt = pointOf(e)
    const ref = osmRef(e)
    if (!kind || !pt || !tags.name || skip.has(ref)) continue
    const en = tags['name:en'] && tags['name:en'] !== tags.name ? tags['name:en'] : undefined
    out.push({ kind, name: tags.name, en, osm: ref, pt, religion: kind === 'worship' ? tags.religion : undefined })
  }
  return out
}

/**
 * Places within `radius` metres of a station, nearest first, grouped by kind in KIND_ORDER, at most
 * `cap` per kind; the rest are counted. A place mapped twice (a point and an outline with the same
 * name and kind within 50 m) is shown once.
 */
export function nearbyFor(
  station: [number, number],
  places: RawPlace[],
  radius = RADIUS_M,
  cap = CAP_PER_KIND,
): { places: NearbyPlace[]; more: Partial<Record<PlaceKind, number>> } {
  const within = places
    .map((p) => ({ p, d: distanceM(station, p.pt) }))
    .filter((x) => x.d <= radius)
    .sort((a, b) => a.d - b.d || a.p.name.localeCompare(b.p.name) || a.p.osm.localeCompare(b.p.osm))
  const seen: { p: RawPlace }[] = []
  const unique = within.filter((x) => {
    const twin = seen.find((s) => s.p.kind === x.p.kind && s.p.name.toLowerCase() === x.p.name.toLowerCase() && distanceM(s.p.pt, x.p.pt) <= 50)
    if (twin) return false
    seen.push(x)
    return true
  })
  const placesOut: NearbyPlace[] = []
  const more: Partial<Record<PlaceKind, number>> = {}
  for (const kind of KIND_ORDER) {
    const list = unique.filter((x) => x.p.kind === kind)
    for (const x of list.slice(0, cap)) {
      const item: NearbyPlace = { k: kind, n: x.p.name, m: roundM(x.d), osm: x.p.osm }
      if (x.p.en) item.en = x.p.en
      if (x.p.religion) item.r = x.p.religion
      placesOut.push(item)
    }
    if (list.length > cap) more[kind] = list.length - cap
  }
  return { places: placesOut, more }
}

/** Groups a station's places by kind, in display order. */
export function groupByKind(places: NearbyPlace[]): [PlaceKind, NearbyPlace[]][] {
  return KIND_ORDER.map((k) => [k, places.filter((p) => p.k === k).sort((a, b) => a.m - b.m)] as [PlaceKind, NearbyPlace[]]).filter(
    ([, list]) => list.length > 0,
  )
}

/** Builds the whole trimmed file. */
export function buildStationNearby(
  stationsRaw: { osm3s?: { timestamp_osm_base?: string }; elements: OsmElement[] },
  nearRaw: { elements: OsmElement[] },
  centres: CityCentre[],
  fetched: string,
): StationNearbyFile {
  const { stations, excluded } = pickStations(stationsRaw.elements, centres)
  const skip = new Set(stationsRaw.elements.map(osmRef))
  const places = placesFrom(nearRaw.elements, skip)
  const names = new Map(centres.map((c) => [c.city, c.cityName]))
  const byCity = new Map<string, NearbyStation[]>()
  for (const s of stations) {
    const { places: list, more } = nearbyFor(s.pt, places)
    const st: NearbyStation = {
      osm: osmRef(s.e),
      name: s.tags.name,
      lat: Math.round(s.pt[0] * 1e6) / 1e6,
      lon: Math.round(s.pt[1] * 1e6) / 1e6,
      places: list,
    }
    if (s.tags['name:en'] && s.tags['name:en'] !== s.tags.name) st.en = s.tags['name:en']
    if (s.tags.network) st.network = s.tags.network
    if (Object.keys(more).length) st.more = more
    const arr = byCity.get(s.city) ?? []
    arr.push(st)
    byCity.set(s.city, arr)
  }
  const cities: NearbyCity[] = [...byCity.entries()]
    .map(([id, list]) => ({ id, name: names.get(id) ?? id, stations: list.sort((a, b) => a.name.localeCompare(b.name) || a.osm.localeCompare(b.osm)) }))
    .sort((a, b) => a.name.localeCompare(b.name))
  return {
    osmBase: stationsRaw.osm3s?.timestamp_osm_base ?? '',
    fetched,
    radiusM: RADIUS_M,
    capPerKind: CAP_PER_KIND,
    licence: 'ODbL 1.0',
    rawFiles: 'bb-data-raw',
    excluded,
    cities,
  }
}
