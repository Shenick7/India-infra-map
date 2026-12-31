/**
 * Turns the text files of an official GTFS feed into the compact JSON the Transit pages read.
 * Values are copied, grouped and counted; nothing is estimated. Blank times stay blank. Bus
 * feeds keep each trip's start time and the median time to each stop (labelled as such);
 * rail and metro feeds keep the exact time of every train at every station.
 */
import type {
  CompiledFeed,
  CompiledPattern,
  CompiledRoute,
  CompiledService,
  CompiledStop,
  CompiledTrip,
  FeedSourceInfo,
  FrequencyWindow,
  RawRow,
} from '../../src/data/transitTypes.ts'

/** RFC 4180 CSV parser (quotes, doubled quotes, CRLF, BOM). Returns header and rows. */
export function parseCsv(text: string): { header: string[]; rows: string[][] } {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  let i = 0
  const n = text.length
  while (i < n) {
    const c = text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        quoted = false
        i++
        continue
      }
      field += c
      i++
      continue
    }
    if (c === '"') {
      quoted = true
      i++
    } else if (c === ',') {
      row.push(field)
      field = ''
      i++
    } else if (c === '\n' || c === '\r') {
      row.push(field)
      field = ''
      if (row.length > 1 || row[0] !== '') rows.push(row)
      row = []
      i += c === '\r' && text[i + 1] === '\n' ? 2 : 1
    } else {
      // Read a run of plain characters at once (much faster on large stop_times files).
      let j = i + 1
      while (j < n) {
        const d = text[j]
        if (d === ',' || d === '\n' || d === '\r' || d === '"') break
        j++
      }
      field += text.slice(i, j)
      i = j
    }
  }
  if (field !== '' || row.length) {
    row.push(field)
    if (row.length > 1 || row[0] !== '') rows.push(row)
  }
  const header = (rows.shift() ?? []).map((h) => h.trim())
  return { header, rows }
}

export function toObjects(text: string | undefined): RawRow[] {
  if (!text) return []
  const { header, rows } = parseCsv(text)
  return rows.map((r) => {
    const o: RawRow = {}
    header.forEach((h, k) => {
      const v = (r[k] ?? '').trim()
      if (v !== '') o[h] = v
    })
    return o
  })
}

/** "25:10:05" -> seconds after midnight; null for blank or malformed values. */
export function parseTime(value: string | undefined): number | null {
  if (!value) return null
  const m = /^\s*(\d{1,3}):(\d{2}):(\d{2})\s*$/.exec(value)
  if (!m) return null
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
}

/** "20240812" -> "2024-08-12". */
export function isoDate(value: string | undefined): string | null {
  if (!value || !/^\d{8}$/.test(value)) return null
  return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
}

/** Route types whose times are kept exactly at every stop (tram, metro, rail, monorail, RRTS). */
export function isExactType(type: number): boolean {
  return [0, 1, 2, 5, 7, 12].includes(type) || (type >= 100 && type < 200) || (type >= 400 && type < 500) || (type >= 900 && type < 1000)
}

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const s = [...values].sort((a, b) => a - b)
  return s[Math.floor((s.length - 1) / 2)]
}

/** Douglas-Peucker on [lat, lon] points; tolerance in degrees. */
export function simplify(points: [number, number][], tolerance: number): [number, number][] {
  if (points.length <= 2) return points
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop() as [number, number]
    const [ay, ax] = points[a]
    const [by, bx] = points[b]
    const dx = bx - ax
    const dy = by - ay
    const len = dx * dx + dy * dy
    let best = -1
    let bestD = 0
    for (let k = a + 1; k < b; k++) {
      const [py, px] = points[k]
      let d: number
      if (len === 0) d = Math.hypot(px - ax, py - ay)
      else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len))
        d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
      }
      if (d > bestD) {
        bestD = d
        best = k
      }
    }
    if (best >= 0 && bestD > tolerance) {
      keep[best] = 1
      stack.push([a, best], [best, b])
    }
  }
  return points.filter((_, k) => keep[k])
}

function round5(n: number): number {
  return Math.round(n * 1e5) / 1e5
}

const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

export interface CompileInput {
  id: string
  texts: Map<string, string>
  source: FeedSourceInfo
  compiledAt: string
}

export function compileFeed({ id, texts, source, compiledAt }: CompileInput): CompiledFeed {
  const count = (name: string) => {
    const t = texts.get(name)
    if (!t) return 0
    let lines = 0
    for (let i = 0; i < t.length; i++) if (t.charCodeAt(i) === 10) lines++
    if (t.length && t[t.length - 1] !== '\n') lines++
    return Math.max(0, lines - 1)
  }
  const files = [...texts.keys()].sort().map((name) => ({ name, rows: count(name) }))

  // ---- services
  const serviceIndex = new Map<string, number>()
  const services: CompiledService[] = []
  const serviceFor = (sid: string): number => {
    let k = serviceIndex.get(sid)
    if (k === undefined) {
      k = services.length
      serviceIndex.set(sid, k)
      services.push({ id: sid, days: WEEKDAYS.map(() => false), start: null, end: null, added: [], removed: [] })
    }
    return k
  }
  for (const c of toObjects(texts.get('calendar.txt'))) {
    if (!c.service_id) continue
    const s = services[serviceFor(c.service_id)]
    s.days = WEEKDAYS.map((d) => c[d] === '1')
    s.start = isoDate(c.start_date)
    s.end = isoDate(c.end_date)
  }
  for (const d of toObjects(texts.get('calendar_dates.txt'))) {
    if (!d.service_id) continue
    const date = isoDate(d.date)
    if (!date) continue
    const s = services[serviceFor(d.service_id)]
    if (d.exception_type === '1') s.added.push(date)
    else if (d.exception_type === '2') s.removed.push(date)
  }
  for (const s of services) {
    s.added.sort()
    s.removed.sort()
  }
  const allDates = services.flatMap((s) => [s.start, s.end, ...s.added].filter((x): x is string => !!x)).sort()
  const validity = { start: allDates[0] ?? null, end: allDates[allDates.length - 1] ?? null }

  // ---- stops
  const stopRows = toObjects(texts.get('stops.txt'))
  const stopById = new Map(stopRows.map((s) => [s.stop_id, s]))

  // ---- routes and trips
  const routeRows = toObjects(texts.get('routes.txt'))
  const tripRows = toObjects(texts.get('trips.txt'))
  const tripById = new Map(tripRows.map((t) => [t.trip_id, t]))
  const freqByTrip = new Map<string, FrequencyWindow[]>()
  for (const f of toObjects(texts.get('frequencies.txt'))) {
    const start = parseTime(f.start_time)
    const end = parseTime(f.end_time)
    const headway = Number(f.headway_secs)
    if (start === null || end === null || !(headway > 0)) continue
    const list = freqByTrip.get(f.trip_id) ?? []
    list.push({ start, end, headway, exact: f.exact_times === '1' })
    freqByTrip.set(f.trip_id, list)
  }

  // ---- stop_times, streamed into per-trip arrays
  type StopTime = { seq: number; stop: string; arr: number | null; dep: number | null }
  const timesByTrip = new Map<string, StopTime[]>()
  {
    const { header, rows } = parseCsv(texts.get('stop_times.txt') ?? '')
    const col = (n: string) => header.indexOf(n)
    const iTrip = col('trip_id')
    const iSeq = col('stop_sequence')
    const iStop = col('stop_id')
    const iArr = col('arrival_time')
    const iDep = col('departure_time')
    for (const r of rows) {
      const trip = (r[iTrip] ?? '').trim()
      let list = timesByTrip.get(trip)
      if (!list) {
        list = []
        timesByTrip.set(trip, list)
      }
      list.push({
        seq: Number(r[iSeq]),
        stop: (r[iStop] ?? '').trim(),
        arr: parseTime(r[iArr]),
        dep: parseTime(r[iDep]),
      })
    }
  }

  // ---- shapes (only kept for exact-time feeds, where lines are few)
  const shapePoints = new Map<string, { seq: number; pt: [number, number] }[]>()
  const routeTypes = new Map(routeRows.map((r) => [r.route_id, Number(r.route_type ?? 3)]))
  const exactTimes = routeRows.length > 0 && routeRows.every((r) => isExactType(Number(r.route_type ?? 3)))
  if (exactTimes) {
    for (const s of toObjects(texts.get('shapes.txt'))) {
      const lat = Number(s.shape_pt_lat)
      const lon = Number(s.shape_pt_lon)
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue
      const list = shapePoints.get(s.shape_id) ?? []
      list.push({ seq: Number(s.shape_pt_sequence), pt: [lat, lon] })
      shapePoints.set(s.shape_id, list)
    }
  }

  const stopIndex = new Map<string, number>()
  const stops: CompiledStop[] = []
  const useStop = (sid: string): number => {
    let k = stopIndex.get(sid)
    if (k !== undefined) return k
    const raw = stopById.get(sid) ?? { stop_id: sid }
    k = stops.length
    stopIndex.set(sid, k)
    const lat = Number(raw.stop_lat)
    const lon = Number(raw.stop_lon)
    stops.push({
      id: sid,
      code: raw.stop_code,
      name: raw.stop_name ?? sid,
      lat: raw.stop_lat && Number.isFinite(lat) ? lat : null,
      lon: raw.stop_lon && Number.isFinite(lon) ? lon : null,
      parent: raw.parent_station,
      locationType: raw.location_type,
      wheelchair: raw.wheelchair_boarding,
      raw,
    })
    if (raw.parent_station) useStop(raw.parent_station)
    return k
  }

  interface Group {
    direction: string | null
    stops: number[]
    trips: { row: RawRow; times: StopTime[]; start: number; offsets: (number | null)[] }[]
  }
  const groupsByRoute = new Map<string, Map<string, Group>>()
  for (const [tripId, list] of timesByTrip) {
    const row = tripById.get(tripId)
    if (!row) continue
    list.sort((a, b) => a.seq - b.seq)
    const first = list[0]
    const start = first?.dep ?? first?.arr
    if (start === null || start === undefined) continue
    const stopIdx = list.map((st) => useStop(st.stop))
    const offsets = list.map((st, k) => {
      const t = k === list.length - 1 ? (st.arr ?? st.dep) : (st.dep ?? st.arr)
      return t === null ? null : t - start
    })
    const direction = row.direction_id ?? null
    const key = `${direction}|${stopIdx.join(',')}`
    const byKey = groupsByRoute.get(row.route_id) ?? new Map<string, Group>()
    groupsByRoute.set(row.route_id, byKey)
    let g = byKey.get(key)
    if (!g) {
      g = { direction, stops: stopIdx, trips: [] }
      byKey.set(key, g)
    }
    g.trips.push({ row, times: list, start, offsets })
  }

  const routes: CompiledRoute[] = []
  for (const r of routeRows) {
    const groups = groupsByRoute.get(r.route_id)
    const exact = isExactType(routeTypes.get(r.route_id) ?? 3)
    const patterns: CompiledPattern[] = []
    for (const g of groups?.values() ?? []) {
      g.trips.sort((a, b) => a.start - b.start)
      let offsets: (number | null)[]
      let offsetsKind: CompiledPattern['offsetsKind']
      if (exact) {
        // The offsets vector shared by the most trips; other trips keep their own.
        const tally = new Map<string, number>()
        for (const t of g.trips) tally.set(JSON.stringify(t.offsets), (tally.get(JSON.stringify(t.offsets)) ?? 0) + 1)
        const top = [...tally.entries()].sort((a, b) => b[1] - a[1])[0][0]
        offsets = JSON.parse(top) as (number | null)[]
        offsetsKind = 'exact'
      } else {
        offsets = g.stops.map((_, k) => median(g.trips.map((t) => t.offsets[k]).filter((x): x is number => x !== null)))
        offsetsKind = 'median'
      }
      const offsetsKey = JSON.stringify(offsets)
      const runs = g.trips.map((t) => t.offsets[t.offsets.length - 1]).filter((x): x is number => x !== null)
      const headsigns = g.trips.map((t) => t.row.trip_headsign).filter((x): x is string => !!x)
      const headsign = mostCommon(headsigns)
      const trips: CompiledTrip[] = g.trips.map((t) => {
        const trip: CompiledTrip = { service: serviceFor(t.row.service_id), start: t.start }
        if (exact) {
          trip.id = t.row.trip_id
          if (JSON.stringify(t.offsets) !== offsetsKey) trip.offsets = t.offsets
          if (t.row.trip_short_name) trip.shortName = t.row.trip_short_name
        }
        if (t.row.trip_headsign && t.row.trip_headsign !== headsign) trip.headsign = t.row.trip_headsign
        const freq = freqByTrip.get(t.row.trip_id)
        if (freq) trip.freq = freq
        return trip
      })
      const pattern: CompiledPattern = {
        direction: g.direction,
        headsign,
        stops: g.stops,
        offsets,
        offsetsKind,
        trips,
        runMin: runs.length ? Math.min(...runs) : null,
        runMax: runs.length ? Math.max(...runs) : null,
      }
      const shapeId = mostCommon(g.trips.map((t) => t.row.shape_id).filter((x): x is string => !!x))
      const pts = shapeId ? shapePoints.get(shapeId) : undefined
      if (pts && pts.length > 1) {
        pts.sort((a, b) => a.seq - b.seq)
        pattern.shape = simplify(
          pts.map((p) => p.pt),
          0.00005,
        ).map(([a, b]) => [round5(a), round5(b)])
      }
      patterns.push(pattern)
    }
    // Main patterns first: most trips, then longest.
    patterns.sort((a, b) => b.trips.length - a.trips.length || b.stops.length - a.stops.length)
    routes.push({
      id: r.route_id,
      shortName: r.route_short_name ?? '',
      longName: r.route_long_name ?? '',
      type: Number(r.route_type ?? 3),
      color: r.route_color,
      textColor: r.route_text_color,
      agencyId: r.agency_id,
      desc: r.route_desc,
      url: r.route_url,
      raw: r,
      patterns,
    })
  }

  const fareRules = toObjects(texts.get('fare_rules.txt'))
  const FARE_RULE_CAP = 20000
  const feedInfo = toObjects(texts.get('feed_info.txt'))[0] ?? null
  // Translations of stop names (for example Malayalam and Hindi), copied as published.
  for (const t of toObjects(texts.get('translations.txt'))) {
    if (t.table_name !== 'stops' || t.field_name !== 'stop_name' || !t.record_id || !t.language) continue
    const k = stopIndex.get(t.record_id)
    if (k === undefined) continue
    const stop = stops[k]
    stop.names = { ...stop.names, [t.language]: t.translation ?? '' }
  }

  return {
    v: 1,
    id,
    compiledFrom: compiledAt,
    source,
    files,
    feedInfo,
    agencies: toObjects(texts.get('agency.txt')),
    services,
    validity,
    exactTimes,
    routes: routes.filter((r) => r.patterns.length > 0),
    stops,
    fares: {
      attributes: toObjects(texts.get('fare_attributes.txt')),
      rules: fareRules.slice(0, FARE_RULE_CAP),
      rulesTotal: fareRules.length,
    },
  }
}

function mostCommon(values: string[]): string | null {
  if (values.length === 0) return null
  const tally = new Map<string, number>()
  for (const v of values) tally.set(v, (tally.get(v) ?? 0) + 1)
  return [...tally.entries()].sort((a, b) => b[1] - a[1])[0][0]
}
