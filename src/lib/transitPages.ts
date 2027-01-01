/**
 * The Transit side: what already runs today (metro, buses, rail), built from official GTFS feeds
 * at build time. Plain HTML pages, like the project pages: no JavaScript needed to read them.
 *
 * Honesty rules carried over from the projects side: every value comes from the operator's file;
 * blank values stay blank; timetables past their validity are shown with a warning; cities and
 * modes without official open data say so instead of showing anything made up.
 */
import {
  GAP_LABEL,
  MODE_LABEL,
  TRANSIT_FEEDS,
  TRANSIT_GAPS,
  type TransitFeedSource,
  type TransitGap,
  type TransitMode,
} from '../data/transitSources'
import type {
  CompiledFeed,
  CompiledPattern,
  CompiledRoute,
  CompiledService,
  CompiledStop,
  CompiledTrip,
  RawRow,
} from '../data/transitTypes'
import { METRO_CHECKED, METRO_COUNT_SOURCE, METRO_SYSTEMS, REUSE_LABEL, type MetroSystem } from '../data/metroSystems'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, type Project } from '../data/types'
import { CITIES } from '../data/cities'
import { projectsNearCity } from './filters'
import { distanceToCorridorKm } from './geo'
import { formatDate, slugify } from './insights'
import { SITE_URL } from './share'
import { REPO_URL } from './text'
import { directoryPath, esc, layout, sideTabs, statusBadge } from './staticPages'
import { sisterSection } from './sisterLinks'

/** Bharat Build's motto, from Shenick: present and future, in one place. */
export const MOTTO = 'Aaj aur kal, ek jagah'
export const MOTTO_EN = 'What runs today and what is being built, in one place'

// ---------------------------------------------------------------- the future side, joined in

function projectCard(p: Project, note?: string): string {
  const meta = CATEGORY_META[p.category]
  return `<li class="card future"><h3><a href="${directoryPath(p)}">${esc(p.name)}</a></h3>
    <p class="badges"><span class="cat" style="--c:${meta.color}"><i aria-hidden="true"></i>${esc(meta.label)}</span> ${statusBadge(p.status)}</p>
    <dl class="mini"><div><dt>Opening</dt><dd>${esc(p.expectedOpening)}</dd></div>${note ? `<div><dt>Link to this ${esc(note.split('|')[0])}</dt><dd>${esc(note.split('|')[1] ?? '')}</dd></div>` : ''}</dl></li>`
}

function futureSection(title: string, projects: Project[], empty: string, notes?: Map<string, string>): string {
  const open = projects.filter((p) => p.status === 'Operational')
  const coming = projects.filter((p) => p.status !== 'Operational')
  if (projects.length === 0) return `<section class="future-wrap"><h2>${esc(title)}</h2><p class="muted">${esc(empty)}</p></section>`
  return `<section class="future-wrap"><p class="stamp">Kal · the future side</p><h2>${esc(title)}</h2>
    <p class="muted">From Bharat Build’s verified projects tracker. Status, dates and costs there are only as stated by linked sources; targets are not guarantees and map lines are indicative.</p>
    ${coming.length ? `<ul class="cards">${coming.map((p) => projectCard(p, notes?.get(p.id))).join('')}</ul>` : ''}
    ${open.length ? `<details><summary>Recently opened projects tracked here (${open.length})</summary><ul class="cards">${open.map((p) => projectCard(p, notes?.get(p.id))).join('')}</ul></details>` : ''}
  </section>`
}

const RAIL_LIKE = new Set(['metro', 'rail', 'hsr'])

/** Rail-type projects whose indicative line passes within `km` of any of these points. */
export function projectsNearPoints(points: [number, number][], km: number): { project: Project; km: number }[] {
  const out: { project: Project; km: number }[] = []
  for (const project of PROJECTS) {
    if (!RAIL_LIKE.has(project.category) && project.id !== 'rrts') continue
    const lines = project.segments ?? [project.waypoints]
    let best = Infinity
    for (const pt of points) for (const line of lines) best = Math.min(best, distanceToCorridorKm(pt, line))
    if (best <= km) out.push({ project, km: best })
  }
  return out.sort((a, b) => a.km - b.km)
}

export const TRANSIT_RAW_BASE = `${REPO_URL}/raw/transit-raw`

// ---------------------------------------------------------------- model

export interface LoadedFeed {
  source: TransitFeedSource
  data: CompiledFeed
}

export interface TransitCity {
  id: string
  name: string
  state: string
  live: LoadedFeed[]
  waiting: TransitFeedSource[]
  gaps: TransitGap[]
  metros: MetroSystem[]
}

export function transitCities(feeds: LoadedFeed[]): TransitCity[] {
  const byId = new Map<string, TransitCity>()
  const city = (id: string, name: string, state: string) => {
    let c = byId.get(id)
    if (!c) {
      c = { id, name, state, live: [], waiting: [], gaps: [], metros: [] }
      byId.set(id, c)
    }
    return c
  }
  for (const source of TRANSIT_FEEDS) {
    const c = city(source.city, source.cityName, source.state)
    const loaded = feeds.find((f) => f.source.id === source.id)
    if (loaded) c.live.push(loaded)
    else c.waiting.push(source)
  }
  for (const m of METRO_SYSTEMS) {
    const c = city(m.city, m.cityName, m.state)
    if (!c.state) c.state = m.state
    c.metros.push(m)
  }
  for (const gap of TRANSIT_GAPS) city(gap.city, gap.cityName, '').gaps.push(gap)
  return [...byId.values()].sort(
    (a, b) =>
      b.live.length - a.live.length ||
      b.waiting.length - a.waiting.length ||
      b.metros.reduce((n, m) => n + m.lines.length, 0) - a.metros.reduce((n, m) => n + m.lines.length, 0) ||
      a.name.localeCompare(b.name),
  )
}

// ---------------------------------------------------------------- paths and labels

export const transitPath = '/transit'
export const transitSourcesPath = '/transit/sources'
export const transitCityPath = (city: string) => `/transit/${city}`

export function routeSlug(route: CompiledRoute): string {
  const name = slugify(route.shortName || route.longName)
  const id = slugify(route.id)
  return name && name !== id ? `${name}-${id}` : id || 'route'
}

export function stationOf(feed: CompiledFeed, stopIndex: number): CompiledStop {
  const stop = feed.stops[stopIndex]
  if (stop.parent) {
    const parent = feed.stops.find((s) => s.id === stop.parent)
    if (parent) return parent
  }
  return stop
}

export function stopSlug(stop: CompiledStop): string {
  const name = slugify(stop.name)
  const id = slugify(stop.id)
  return name && name !== id ? `${name}-${id}` : id || 'stop'
}

export const linePath = (feedId: string, route: CompiledRoute) => `/transit/${feedId}/line/${routeSlug(route)}`
export const stopPath = (feedId: string, stop: CompiledStop) => `/transit/${feedId}/stop/${stopSlug(stop)}`

export function routeName(route: CompiledRoute): string {
  if (route.shortName && route.longName && route.longName !== route.shortName) return `${route.longName} (${route.shortName})`
  return route.longName || route.shortName || route.id
}

function routeColor(route: CompiledRoute): string {
  return route.color && /^[0-9a-f]{6}$/i.test(route.color) ? `#${route.color}` : 'var(--accent)'
}

/** Seconds after midnight -> "06:05" or "00:20 (after midnight)" for GTFS times past 24:00. */
export function clock(seconds: number, withSeconds = false): string {
  const day = Math.floor(seconds / 86400)
  const s = seconds - day * 86400
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const base = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}${withSeconds ? `:${String(sec).padStart(2, '0')}` : ''}`
  return day > 0 ? `${base} (after midnight)` : base
}

/** Duration in seconds -> "12 min 34 s" / "1 h 02 min". */
export function duration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h) return `${h} h ${String(m).padStart(2, '0')} min`
  return s ? `${m} min ${s} s` : `${m} min`
}

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function daysLabel(days: boolean[]): string {
  const on = days.map((d, i) => (d ? i : -1)).filter((i) => i >= 0)
  if (on.length === 0) return 'Only on listed dates'
  if (on.length === 7) return 'Every day'
  // One contiguous run, e.g. Mon–Sat.
  if (on[on.length - 1] - on[0] === on.length - 1 && on.length > 2) return `${DAY_SHORT[on[0]]}–${DAY_SHORT[on[on.length - 1]]}`
  return on.map((i) => DAY_SHORT[i]).join(', ')
}

export function serviceLabel(service: CompiledService): string {
  const parts = [daysLabel(service.days)]
  if (service.added.length) parts.push(`plus ${service.added.length} listed date${service.added.length === 1 ? '' : 's'}`)
  if (service.removed.length) parts.push(`except ${service.removed.length} listed date${service.removed.length === 1 ? '' : 's'}`)
  return parts.join(', ')
}

function serviceRange(service: CompiledService): string {
  if (service.start && service.end) return `${formatDate(service.start)} to ${formatDate(service.end)}`
  const dates = [...service.added].sort()
  if (dates.length) return `${formatDate(dates[0])} to ${formatDate(dates[dates.length - 1])}`
  return 'dates not given'
}

export type FeedState = 'current' | 'expired' | 'not-started' | 'undated'

export function feedState(feed: CompiledFeed, today: string): FeedState {
  const { start, end } = feed.validity
  if (!start || !end) return 'undated'
  if (end < today) return 'expired'
  if (start > today) return 'not-started'
  return 'current'
}

function operatorShort(source: TransitFeedSource): string {
  const m = /\(([^)]+)\)\s*$/.exec(source.operator)
  return m ? m[1] : source.operator
}

export function validityNote(lf: LoadedFeed, today: string): string {
  const { data, source } = lf
  const state = feedState(data, today)
  const range =
    data.validity.start && data.validity.end
      ? `${formatDate(data.validity.start)} to ${formatDate(data.validity.end)}`
      : 'no dates given'
  if (state === 'expired')
    return `<p class="warn"><b>Old timetable.</b> This is the newest timetable ${esc(operatorShort(source))} has published, and it was valid from ${esc(range)}. ${esc(operatorShort(source))} has not published a newer one, so times and fares may have changed since. Check with the operator before you travel.</p>`
  if (state === 'not-started')
    return `<p class="warn">This timetable starts on ${esc(formatDate(data.validity.start ?? ''))} (valid ${esc(range)}).</p>`
  if (state === 'undated') return `<p class="warn">The operator’s file gives no validity dates.</p>`
  return `<p class="muted">Timetable valid ${esc(range)}, as published by ${esc(operatorShort(source))}.</p>`
}

function attributionBlock(feeds: LoadedFeed[] | TransitFeedSource[]): string {
  const sources = feeds.map((f) => ('source' in f ? f.source : f))
  const unique = [...new Map(sources.map((s) => [s.id, s])).values()]
  if (unique.length === 0) return ''
  return `<aside class="credits"><h2>Source and credit</h2><ul class="plain">${unique
    .map(
      (s) =>
        `<li>${esc(s.attribution)}. <a href="${esc(s.officialPage)}" rel="noopener" target="_blank">${esc(
          s.operator,
        )} open data</a> · <a href="${esc(s.termsUrl)}" rel="noopener" target="_blank">terms</a></li>`,
    )
    .join(
      '',
    )}</ul><p class="signature">Read, sorted and laid out by Bharat Build — A Shenick Jain Product. Every time and fare above is the operator’s own.</p><p class="muted">Bharat Build is independent and is not endorsed by these operators. Data is shown as published, with no warranty. See <a href="${transitSourcesPath}">all transit sources</a>.</p></aside>`
}

export const tabs = sideTabs

function searchBox(): string {
  return `<form class="filters" id="transit-search" role="search" aria-label="Search stations, stops and lines" action="${transitPath}">
    <label>Search stations, stops and lines <input type="search" name="q" placeholder="Station, stop, line or city" autocomplete="off" /></label>
    <p class="hint">Searches the official data on this site only. Results appear as you type.</p>
    <ul id="transit-results" class="results" aria-live="polite"></ul>
  </form>`
}

function rawTable(row: RawRow, caption: string): string {
  const keys = Object.keys(row)
  if (keys.length === 0) return ''
  return `<details><summary>${esc(caption)}</summary><div class="table-wrap"><table><thead><tr><th>Field</th><th>Value as published</th></tr></thead><tbody>${keys
    .map((k) => `<tr><td><code>${esc(k)}</code></td><td>${esc(row[k])}</td></tr>`)
    .join('')}</tbody></table></div></details>`
}

function rowsTable(rows: RawRow[], caption: string, limit = 2000): string {
  if (rows.length === 0) return ''
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))]
  const shown = rows.slice(0, limit)
  return `<details><summary>${esc(caption)} (${rows.length} row${rows.length === 1 ? '' : 's'})</summary><div class="table-wrap"><table><thead><tr>${keys
    .map((k) => `<th><code>${esc(k)}</code></th>`)
    .join('')}</tr></thead><tbody>${shown
    .map((r) => `<tr>${keys.map((k) => `<td>${esc(r[k] ?? '')}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>${
    rows.length > limit ? `<p class="muted">First ${limit} rows shown; the full file is on the sources page.</p>` : ''
  }</details>`
}

function meta(path: string, title: string, description: string) {
  return {
    path,
    title: `${title} | Bharat Build`,
    description,
    image: `${SITE_URL}/og/home.png`,
    imageAlt: 'Bharat Build',
  }
}

// ---------------------------------------------------------------- timetable helpers

export function tripOffsets(pattern: CompiledPattern, trip: CompiledTrip): (number | null)[] {
  return trip.offsets ?? pattern.offsets
}

/** Time of a trip at stop position k (exact feeds), or null when the operator left it blank. */
export function timeAt(pattern: CompiledPattern, trip: CompiledTrip, k: number): number | null {
  const off = tripOffsets(pattern, trip)[k]
  return off === null || off === undefined ? null : trip.start + off
}

/** Departures grouped by clock hour: "06" -> ["05", "13", ...]. */
export function byHour(times: number[]): [string, string[]][] {
  const groups = new Map<string, string[]>()
  for (const t of [...times].sort((a, b) => a - b)) {
    const label = clock(t)
    const hour = label.slice(0, 2) + (t >= 86400 ? '+' : '')
    const list = groups.get(hour) ?? []
    list.push(label.slice(3, 5))
    groups.set(hour, list)
  }
  return [...groups.entries()]
}

/** "Pehli / aakhri" (first / last) chips: the house style for first and last departures. */
function firstLast(times: number[], vehicle: string): string {
  if (times.length === 0) return ''
  return `<p class="fl"><span class="chip"><small>Pehli · first ${esc(vehicle)}</small><b>${esc(clock(Math.min(...times)))}</b></span><span class="chip"><small>Aakhri · last ${esc(
    vehicle,
  )}</small><b>${esc(clock(Math.max(...times)))}</b></span><span class="chip"><small>Kitni · how many</small><b>${times.length}</b></span></p>`
}

function hourBoard(times: number[], caption: string, vehicle = 'train'): string {
  if (times.length === 0) return `<p class="muted">No departures in the file for ${esc(caption)}.</p>`
  const rows = byHour(times)
    .map(([h, mins]) => `<tr><th scope="row">${esc(h.replace('+', ''))}${h.endsWith('+') ? ' <small>after midnight</small>' : ''}</th><td class="mins">${mins.map(esc).join(' ')}</td></tr>`)
    .join('')
  return `${firstLast(times, vehicle)}<div class="table-wrap"><table class="board"><caption>${esc(caption)}: ${times.length} departure${times.length === 1 ? '' : 's'}, first ${esc(
    clock(Math.min(...times)),
  )}, last ${esc(clock(Math.max(...times)))}</caption><thead><tr><th>Hour</th><th>Minutes past the hour</th></tr></thead><tbody>${rows}</tbody></table></div>`
}

function hourBars(times: number[]): string {
  const counts = new Array(28).fill(0) as number[]
  for (const t of times) counts[Math.min(27, Math.floor(t / 3600))]++
  const max = Math.max(1, ...counts)
  const rows = counts
    .map((n, h) => (n ? `<div class="bar-row"><span>${String(h % 24).padStart(2, '0')}:00${h >= 24 ? '+' : ''}</span><span class="bar"><i style="width:${Math.round((n / max) * 100)}%;background:var(--accent)"></i></span><span>${n}</span></div>` : ''))
    .join('')
  return `<div class="hours" role="img" aria-label="Departures in each hour">${rows}</div>`
}

function freqText(trip: CompiledTrip, offset: number | null): string {
  return (trip.freq ?? [])
    .map(
      (f) =>
        `${f.exact ? 'Every' : 'About every'} ${duration(f.headway)} from ${clock(f.start + (offset ?? 0))} to ${clock(f.end + (offset ?? 0))}`,
    )
    .join('; ')
}

function servicesUsed(feed: CompiledFeed, trips: CompiledTrip[]): CompiledService[] {
  const ids = [...new Set(trips.map((t) => t.service))].sort((a, b) => a - b)
  return ids.map((i) => feed.services[i])
}

function serviceIndex(feed: CompiledFeed, service: CompiledService): number {
  return feed.services.indexOf(service)
}

/** The stop's name, plus translations from the operator's file. */
function stopNames(stop: CompiledStop): string {
  const extra = Object.values(stop.names ?? {}).filter(Boolean)
  return extra.length ? `${esc(stop.name)} <span class="muted" lang="mul">(${extra.map(esc).join(' · ')})</span>` : esc(stop.name)
}

// ---------------------------------------------------------------- line drawing

function lineSvg(feed: CompiledFeed, route: CompiledRoute, pattern: CompiledPattern): string {
  const stopPts = pattern.stops
    .map((k) => feed.stops[k])
    .filter((s) => s.lat !== null && s.lon !== null)
    .map((s) => ({ stop: s, pt: [s.lat as number, s.lon as number] as [number, number] }))
  const line = pattern.shape ?? stopPts.map((p) => p.pt)
  if (line.length < 2) return ''
  const all = [...line, ...stopPts.map((p) => p.pt)]
  const lats = all.map((p) => p[0])
  const lons = all.map((p) => p[1])
  const k = Math.cos(((Math.min(...lats) + Math.max(...lats)) / 2) * (Math.PI / 180))
  const minX = Math.min(...lons) * k
  const maxX = Math.max(...lons) * k
  const minY = -Math.max(...lats)
  const maxY = -Math.min(...lats)
  const w = 640
  const pad = 24
  const span = Math.max(maxX - minX, maxY - minY) || 1
  const scale = (w - 2 * pad) / span
  const h = Math.round((maxY - minY) * scale + 2 * pad)
  const xy = ([lat, lon]: [number, number]) =>
    `${((lon * k - minX) * scale + pad).toFixed(1)},${((-lat - minY) * scale + pad).toFixed(1)}`
  const color = routeColor(route)
  return `<figure class="line-fig"><svg viewBox="0 0 ${w} ${Math.max(h, 120)}" role="img" aria-label="Line drawing of ${esc(
    routeName(route),
  )}"><polyline points="${line.map(xy).join(' ')}" fill="none" stroke="${color}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>${stopPts
    .map((p) => {
      const [x, y] = xy(p.pt).split(',')
      return `<a href="${stopPath(feed.id, stationOf(feed, feed.stops.indexOf(p.stop)))}"><circle cx="${x}" cy="${y}" r="5" fill="var(--bg)" stroke="${color}" stroke-width="2.5"><title>${esc(
        p.stop.name,
      )}</title></circle></a>`
    })
    .join('')}${[stopPts[0], stopPts[stopPts.length - 1]]
    .filter(Boolean)
    .map((p) => {
      const [x, y] = xy(p.pt).split(',').map(Number)
      const right = x < w / 2
      return `<text x="${(right ? x + 10 : x - 10).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${right ? 'start' : 'end'}" class="term-label">${esc(p.stop.name)}</text>`
    })
    .join('')}</svg><figcaption class="muted">${
    pattern.shape
      ? 'Drawn from the operator’s own track shape (shapes.txt) and station coordinates, north at the top.'
      : 'Straight lines between the operator’s station coordinates (the file has no track shape), north at the top.'
  }</figcaption></figure>`
}

// ---------------------------------------------------------------- fares

/** Origin–destination fare matrix, when fares are given by zone (fare_rules origin_id/destination_id). */
function fareMatrix(feed: CompiledFeed, order: number[]): string {
  const { attributes, rules } = feed.fares
  if (attributes.length === 0) return ''
  const price = new Map(attributes.map((a) => [a.fare_id, a]))
  const zoned = rules.filter((r) => r.origin_id && r.destination_id && !r.route_id)
  const stations = order.map((k) => feed.stops[k])
  const zoneOf = (s: CompiledStop) => s.raw.zone_id
  if (zoned.length === 0 || stations.some((s) => !zoneOf(s))) {
    return `<h2>Fares</h2>${rowsTable(attributes, 'Fare types (fare_attributes.txt)')}${rowsTable(rules, 'Fare rules (fare_rules.txt)')}`
  }
  const cell = new Map(zoned.map((r) => [`${r.origin_id}|${r.destination_id}`, r.fare_id]))
  const currency = [...new Set(attributes.map((a) => a.currency_type).filter(Boolean))].join(', ')
  const head = stations.map((s) => `<th scope="col"><span class="vert">${esc(s.name)}</span></th>`).join('')
  const body = stations
    .map((from) => {
      const cells = stations
        .map((to) => {
          if (from === to) return '<td class="muted">–</td>'
          const fid = cell.get(`${zoneOf(from)}|${zoneOf(to)}`)
          const a = fid ? price.get(fid) : undefined
          return a ? `<td>${esc(String(Number(a.price)))}</td>` : '<td class="nv">not listed</td>'
        })
        .join('')
      return `<tr><th scope="row">${esc(from.name)}</th>${cells}</tr>`
    })
    .join('')
  return `<h2>Fares between stations</h2><p class="muted">Single-journey fares in ${esc(currency || 'the listed currency')} from the operator’s fare tables (fare_attributes.txt and fare_rules.txt). Rows are where you board, columns where you get off.</p>
  <details open><summary>Fare table</summary><div class="table-wrap fare"><table><thead><tr><th>From \\ To</th>${head}</tr></thead><tbody>${body}</tbody></table></div></details>
  ${rowsTable(attributes, 'Fare types as published (fare_attributes.txt)')}`
}

// ---------------------------------------------------------------- overview

export function transitIndexPage(feeds: LoadedFeed[], today: string): string {
  const cities = transitCities(feeds)
  const cityCards = cities
    .filter((c) => c.id !== 'india')
    .map((c) => {
      const future = futureForCity(c).filter((p) => p.status !== 'Operational').length
      const lines = c.live.reduce((n, f) => n + f.data.routes.length, 0)
      const stops = c.live.reduce((n, f) => n + new Set(f.data.stops.filter((s) => !s.parent).map((s) => s.id)).size, 0)
      const modes = (list: { mode: TransitMode }[]) => [...new Set(list.map((x) => MODE_LABEL[x.mode]))].join(', ')
      return `<li class="card"><h2><a href="${transitCityPath(c.id)}">${esc(c.name)}</a></h2>
        <p class="badges">${c.live.length ? `<span class="st st-operational"><i aria-hidden="true"></i>${esc(modes(c.live.map((f) => f.source)))}</span>` : ''}${
          !c.live.length && c.metros.length ? `<span class="st st-operational"><i aria-hidden="true"></i>${c.metros.length === 1 ? 'Metro running' : `${c.metros.length} systems running`}</span>` : ''
        }${
          c.waiting.length ? `<span class="st st-planned"><i aria-hidden="true"></i>Waiting: ${esc(modes(c.waiting))}</span>` : ''
        }</p>
        ${
          c.live.length
            ? `<p><b>Aaj:</b> ${lines} line${lines === 1 ? '' : 's'} and ${stops} stations or stops from official data.</p>`
            : c.metros.length
              ? (() => {
                  const n = c.metros.reduce((k, m) => k + m.lines.length, 0)
                  const named = n ? `${n} line${n === 1 ? '' : 's'} named from the operator’s own pages. ` : ''
                  const times = c.metros.some((m) => m.timingsPage) ? 'First and last trains on the operator’s site.' : 'No official timetable page linked yet.'
                  return `<p><b>Aaj:</b> ${esc(c.metros.map((m) => m.system).join(', '))}. ${esc(named + times)}</p>`
                })()
              : c.waiting.length
              ? '<p class="muted"><b>Aaj:</b> the official file needs a request or sign-up first.</p>'
              : '<p class="muted"><b>Aaj:</b> no official open timetable published.</p>'
        }
        <p><b>Kal:</b> ${future ? `${future} project${future === 1 ? '' : 's'} being built or planned nearby` : 'no tracked project nearby yet'}.</p>
        ${c.live.map((f) => (feedState(f.data, today) === 'expired' ? `<p class="nv">${esc(operatorShort(f.source))} timetable is old (valid to ${esc(formatDate(f.data.validity.end ?? ''))}).</p>` : '')).join('')}
      </li>`
    })
    .join('')
  const coverage = [
    ...TRANSIT_FEEDS.map((s) => {
      const lf = feeds.find((f) => f.source.id === s.id)
      const status = lf
        ? feedState(lf.data, today) === 'expired'
          ? '<span class="st st-partially-open"><i aria-hidden="true"></i>Shown, old timetable</span>'
          : '<span class="st st-operational"><i aria-hidden="true"></i>Shown</span>'
        : '<span class="st st-planned"><i aria-hidden="true"></i>Official, needs a request</span>'
      return `<tr><td>${esc(s.cityName)}</td><td>${esc(MODE_LABEL[s.mode])}</td><td>${esc(s.operator)}</td><td>${status}</td><td>${esc(
        lf ? `Official GTFS file, fetched ${formatDate(lf.data.source.fetchedAt.slice(0, 10))}` : s.fetch.kind === 'request' ? s.fetch.how : '',
      )}</td></tr>`
    }),
    ...METRO_SYSTEMS.filter((m) => !m.feedId).map(
      (m) =>
        `<tr><td>${esc(m.cityName)}</td><td>${esc(m.kind === 'rapid-rail' ? MODE_LABEL['rapid-rail'] : MODE_LABEL.metro)}</td><td>${esc(m.operator)}</td><td><span class="st ${REUSE_TONE[m.reuse]}"><i aria-hidden="true"></i>${esc(
          REUSE_LABEL[m.reuse],
        )}</span></td><td>${esc(m.lines.length ? `${m.lines.length} line${m.lines.length === 1 ? '' : 's'} named, with end stations, from the operator’s own pages. No times copied.` : 'Running; link to the operator only.')}</td></tr>`,
    ),
    ...TRANSIT_GAPS.map(
      (g) =>
        `<tr><td>${esc(g.cityName)}</td><td>${esc(g.modes.map((m) => MODE_LABEL[m]).join(', '))}</td><td>${esc(g.operators)}</td><td><span class="st st-under-construction"><i aria-hidden="true"></i>${esc(
          GAP_LABEL[g.status],
        )}</span></td><td>${esc(g.note)}</td></tr>`,
    ),
  ].join('')
  const body = `${tabs('transit')}
    <section class="intro transit-hero">
      <p class="stamp">${esc(MOTTO)} · ${esc(MOTTO_EN)}</p>
      <h1>Transit running now: metro, buses and trains</h1>
      <p><b>Aaj</b> is what runs today, <span lang="hi">seedha operator ki timetable se</span> (straight from the operator’s own timetable). <b>Kal</b> is what is being built, from the <a href="/projects">projects tracker</a>. Each city page shows both.</p>
      <p>Lines, stations, stops, timetables and fares that operators publish themselves as open data (GTFS). Every time and fare here is copied from the operator’s file; nothing is estimated or filled in. Where a city or mode has no official open data, this page says so.</p>
    </section>
    <p class="muted">${esc(METRO_COUNT_SOURCE.text)} (${ext(METRO_COUNT_SOURCE.url, METRO_COUNT_SOURCE.label)}). All ${new Set(METRO_SYSTEMS.filter((m) => m.kind === 'metro').map((m) => m.city)).size} cities with a metro running have a page here, plus Namo Bharat.</p>
    <p class="fl"><a class="chip chip-link" href="/station-ke-paas"><small>New · from OpenStreetMap</small><b>Station ke paas: what’s near every metro station →</b></a></p>
    ${searchBox()}
    <h2>Cities</h2>
    <ul class="cards">${cityCards}</ul>
    <h2>What is covered, and what is not</h2>
    <p class="muted">Checked on ${esc(formatDate(today))}. Live train running status is not shown: there is no official open feed for it.</p>
    <div class="table-wrap"><table><thead><tr><th>City</th><th>Mode</th><th>Operator</th><th>Status</th><th>Details</th></tr></thead><tbody>${coverage}</tbody></table></div>
    ${attributionBlock(feeds)}`
  return layout({
    meta: meta(
      transitPath,
      'Transit running now: official metro, bus and train timetables',
      'Official metro, bus and train lines, stations, timetables and fares in Indian cities, from operators’ own open data, with clear notes where none is published.',
    ),
    active: transitPath,
    body,
  })
}

// ---------------------------------------------------------------- city


// ---------------------------------------------------------------- every metro city

/** Tracked projects for a city's Kal section: the tracker's own city match, else rail projects near the metro. */
export function futureForCity(city: TransitCity): Project[] {
  if (CITIES.some((c) => c.id === city.id)) return projectsNearCity(PROJECTS, city.id)
  const points = city.metros.map((m) => m.near)
  return points.length ? projectsNearPoints(points, 20).map((n) => n.project) : []
}

const REUSE_TONE: Record<MetroSystem['reuse'], string> = {
  open: 'st-operational',
  'open-file': 'st-operational',
  'ask-by-email': 'st-partially-open',
  'written-permission': 'st-under-construction',
  'all-rights-reserved': 'st-under-construction',
  'not-checked': 'st-planned',
}

function ext(url: string, label: string): string {
  return `<a href="${esc(url)}" rel="noopener" target="_blank">${esc(label)}</a>`
}

/** One metro system as the house style: an LED board of its lines, Pehli / Aakhri pointer, and honest notes. */
export function metroSystemCard(m: MetroSystem, hasFeed: boolean): string {
  const kind = m.kind === 'rapid-rail' ? MODE_LABEL['rapid-rail'] : MODE_LABEL.metro
  const hasFacts = m.lines.some((l) => l.facts?.length)
  const rows = m.lines
    .map(
      (l) =>
        `<tr><th scope="row">${esc(l.name)}</th><td>${esc(l.ends[0])} ⇄ ${esc(l.ends[1])}</td>${hasFacts ? `<td>${esc((l.facts ?? []).join(' · '))}</td>` : ''}<td>${ext(
          l.source,
          'Source',
        )}</td></tr>`,
    )
    .join('')
  const board = m.lines.length
    ? `<div class="table-wrap"><table class="board metro-board"><caption>Lines running today, as ${esc(operatorName(m))} names them (checked ${esc(
        formatDate(METRO_CHECKED),
      )})</caption><thead><tr><th scope="col">Line</th><th scope="col">End to end</th>${hasFacts ? '<th scope="col">Facts</th>' : ''}<th scope="col">Read on</th></tr></thead><tbody>${rows}</tbody></table></div>`
    : hasFeed
      ? ''
      : m.linesNote
        ? `<p class="muted">${esc(m.linesNote)}</p>`
        : `<p class="muted">Line names are not listed here yet: ${esc(
          m.reuse === 'not-checked' ? 'the operator’s website could not be read on the check date' : 'they were not confirmed on the operator’s own pages on the check date',
        )}.</p>`
  const timings = hasFeed
    ? '<p class="fl"><span class="chip"><small>Pehli · Aakhri</small><b>Below ↓</b></span><span class="chip"><small>Source</small><b>Open file</b></span></p>'
    : m.timingsPage
      ? `<p class="fl"><a class="chip chip-link" href="${esc(m.timingsPage)}" rel="noopener" target="_blank"><small>Pehli · Aakhri · first and last trains</small><b>On ${esc(
          operatorName(m),
        )}’s site ↗</b></a></p><p class="muted">Times are not copied here because ${esc(operatorName(m))}’s terms ${
          m.reuse === 'open' ? 'are open but it publishes no station timetable' : 'do not allow it'
        }. ${ext(m.timingsPage, m.timingsLabel ?? 'Operator’s timings page')}.</p>`
      : `<p class="muted">No first and last train times are shown: no official page with them could be linked on the check date.</p>`
  const facts = (m.systemFacts ?? []).map((f) => `<li>${esc(f.text)} <span class="muted">(${ext(f.source, f.sourceLabel)})</span></li>`).join('')
  return `<li class="card metro-card"><h3>${esc(m.system)}</h3>
    <p class="badges"><span class="st st-operational"><i aria-hidden="true"></i>${esc(kind)} · running</span><span class="st ${REUSE_TONE[m.reuse]}"><i aria-hidden="true"></i>${esc(
      REUSE_LABEL[m.reuse],
    )}</span></p>
    <p><b>Operator:</b> ${m.website ? ext(m.website, m.operator) : esc(m.operator)}</p>
    ${board}
    ${timings}
    ${facts ? `<ul class="plain">${facts}</ul>` : ''}
    <p class="muted">${esc(m.termsNote)}${m.termsUrl ? ` ${ext(m.termsUrl, 'Read the terms')}.` : ''}</p>
    ${m.note ? `<p class="muted">${esc(m.note)}</p>` : ''}
  </li>`
}

function operatorName(m: MetroSystem): string {
  const k = m.operator.match(/\(([^)]+)\)/)
  return k ? k[1] : m.operator.split(',')[0]
}

function metroSection(city: TransitCity): string {
  if (!city.metros.length) return ''
  const feedIds = new Set(city.live.map((f) => f.source.id))
  return `<section><h2>Metro and rapid rail running today</h2><ul class="cards one-col">${city.metros
    .map((m) => metroSystemCard(m, !!m.feedId && feedIds.has(m.feedId)))
    .join('')}</ul></section>`
}

export function transitCityPage(city: TransitCity, today: string, nearby = false): string {
  const live = city.live
    .map((lf) => {
      const lines = lf.data.routes
        .map((r) => {
          const main = r.patterns[0]
          const ends = main ? `${stationOf(lf.data, main.stops[0]).name} – ${stationOf(lf.data, main.stops[main.stops.length - 1]).name}` : ''
          const trips = r.patterns.reduce((n, p) => n + p.trips.length, 0)
          return `<li class="card"><h3><span class="swatch" style="background:${routeColor(r)}" aria-hidden="true"></span><a href="${linePath(
            lf.source.id,
            r,
          )}">${esc(routeName(r))}</a></h3><p>${esc(ends)}</p><p class="muted">${main ? main.stops.length : 0} stops · ${trips} scheduled trips in the file</p></li>`
        })
        .join('')
      const stations = [...new Map(lf.data.stops.filter((s) => !s.parent).map((s) => [s.id, s])).values()]
        .filter((s) => lf.data.routes.some((r) => r.patterns.some((p) => p.stops.some((k) => stationOf(lf.data, k).id === s.id))))
        .sort((a, b) => a.name.localeCompare(b.name))
      return `<section><h2>${esc(MODE_LABEL[lf.source.mode])} · ${esc(lf.source.operator)}</h2>${validityNote(lf, today)}
        <ul class="cards">${lines}</ul>
        <details><summary>All ${stations.length} ${lf.source.mode === 'bus' ? 'stops' : 'stations'} A–Z</summary><ul class="az">${stations
          .map((s) => `<li><a href="${stopPath(lf.source.id, s)}">${esc(s.name)}</a></li>`)
          .join('')}</ul></details></section>`
    })
    .join('')
  const waiting = city.waiting
    .map(
      (s) =>
        `<li><b>${esc(MODE_LABEL[s.mode])}, ${esc(s.operator)}:</b> official data exists, but it is not open to download yet. ${esc(
          s.fetch.kind === 'request' ? s.fetch.how : '',
        )} <a href="${esc(s.officialPage)}" rel="noopener" target="_blank">Operator’s open data page</a></li>`,
    )
    .join('')
  const gaps = city.gaps
    .map((g) => `<li><b>${esc(g.modes.map((m) => MODE_LABEL[m]).join(', '))}:</b> ${esc(GAP_LABEL[g.status])}. ${esc(g.note)}</li>`)
    .join('')
  const body = `${tabs('transit')}<p class="crumbs"><a href="${transitPath}">Transit</a> › ${esc(city.name)}</p>
    <p class="stamp">${esc(MOTTO)} · ${esc(MOTTO_EN)}</p>
    <h1>${esc(city.name)}: what runs today, and what’s coming</h1>
    <p class="stamp">Aaj · running today</p>
    ${nearby ? `<p class="fl"><a class="chip chip-link" href="/station-ke-paas/${city.id}"><small>Hospitals, police, parks near each station</small><b>Station ke paas in ${esc(city.name)} →</b></a></p>` : ''}
    ${metroSection(city)}
    ${live || (city.metros.length ? '' : '<p class="muted">No official timetable data is shown for this city yet.</p>')}
    ${waiting ? `<h2>Waiting for the official file</h2><ul class="plain">${waiting}</ul>` : ''}
    ${gaps ? `<h2>Not available as official open data</h2><ul class="plain">${gaps}</ul>` : ''}
    ${futureSection(`Coming next in and around ${city.name}`, futureForCity(city), `No tracked project near ${city.name} yet.`)}
    ${sisterSection({ state: city.state, cityName: city.name })}
    ${searchBox()}
    ${attributionBlock(city.live)}`
  return layout({
    meta: meta(
      transitCityPath(city.id),
      `${city.name} metro, bus and train timetables from official data`,
      `Lines, stations, first and last trains, timetables and fares in ${city.name} from the operators’ own open data.`,
    ),
    active: transitPath,
    body,
  })
}

// ---------------------------------------------------------------- line

function patternTitle(feed: CompiledFeed, p: CompiledPattern): string {
  const from = stationOf(feed, p.stops[0]).name
  const to = stationOf(feed, p.stops[p.stops.length - 1]).name
  return `${from} → ${to}`
}

function stopList(lf: LoadedFeed, p: CompiledPattern): string {
  const feed = lf.data
  const rows = p.stops
    .map((k, i) => {
      const st = stationOf(feed, k)
      const off = p.offsets[i]
      return `<tr><td>${i + 1}</td><td><a href="${stopPath(feed.id, st)}">${stopNames(st)}</a></td><td>${
        off === null ? '<span class="nv">not given</span>' : esc(duration(off))
      }</td></tr>`
    })
    .join('')
  const head =
    p.offsetsKind === 'exact'
      ? 'Time from the first station (the timing most trains in the file use)'
      : 'Typical time from the first stop (median of the operator’s scheduled trips)'
  return `<div class="table-wrap"><table><thead><tr><th>#</th><th>${feed.exactTimes ? 'Station' : 'Stop'}</th><th>${head}</th></tr></thead><tbody>${rows}</tbody></table></div>`
}

function patternTimetable(feed: CompiledFeed, p: CompiledPattern): string {
  return servicesUsed(feed, p.trips)
    .map((svc) => {
      const si = serviceIndex(feed, svc)
      const trips = p.trips.filter((t) => t.service === si)
      const fixed = trips.filter((t) => !t.freq)
      const freq = trips.filter((t) => t.freq)
      const times = fixed.map((t) => t.start)
      return `<h3>${esc(serviceLabel(svc))} <small class="muted">(service ${esc(svc.id)}, ${esc(serviceRange(svc))})</small></h3>
        ${fixed.length ? hourBoard(times, `Departures from ${stationOf(feed, p.stops[0]).name}`, feed.exactTimes ? 'train' : 'bus') + hourBars(times) : ''}
        ${freq.length ? `<ul class="plain">${freq.map((t) => `<li>${esc(freqText(t, 0))}</li>`).join('')}</ul>` : ''}`
    })
    .join('')
}

function tripsTable(feed: CompiledFeed, p: CompiledPattern): string {
  if (!feed.exactTimes) return ''
  const last = p.stops.length - 1
  const rows = p.trips
    .map((t) => {
      const end = timeAt(p, t, last)
      return `<tr><td><code>${esc(t.id ?? '')}</code></td><td>${esc(feed.services[t.service].id)}</td><td>${esc(clock(t.start, true))}</td><td>${
        end === null ? '' : esc(clock(end, true))
      }</td><td>${end === null ? '' : esc(duration(end - t.start))}</td></tr>`
    })
    .join('')
  return `<details><summary>Every trip in the file (${p.trips.length})</summary><div class="table-wrap"><table><thead><tr><th>trip_id</th><th>service_id</th><th>Departs</th><th>Arrives</th><th>Journey</th></tr></thead><tbody>${rows}</tbody></table></div></details>`
}

function pointsOf(feed: CompiledFeed, stopIdx: number[]): [number, number][] {
  return stopIdx
    .map((k) => stationOf(feed, k))
    .filter((s) => s.lat !== null && s.lon !== null)
    .map((s) => [s.lat as number, s.lon as number])
}

function lineFuture(feed: CompiledFeed, main: CompiledPattern): string {
  if (!feed.exactTimes) return ''
  const near = projectsNearPoints(pointsOf(feed, main.stops), 2)
  const notes = new Map(near.map((n) => [n.project.id, `line|indicative line passes about ${n.km < 0.1 ? '0' : n.km.toFixed(1)} km from a station`]))
  return futureSection(
    'What’s being built that touches this line',
    near.map((n) => n.project),
    'No tracked metro, rail or high-speed rail project comes within 2 km of this line’s stations.',
    notes,
  )
}

export function transitLinePage(lf: LoadedFeed, route: CompiledRoute, today: string, cityName: string): string {
  const feed = lf.data
  const main = route.patterns[0]
  const directions = route.patterns.filter((p, i) => i === 0 || p.stops.length >= main.stops.length * 0.9).slice(0, 2)
  const others = route.patterns.filter((p) => !directions.includes(p))
  const run = (p: CompiledPattern) =>
    p.runMin === null ? '' : p.runMin === p.runMax ? duration(p.runMin) : `${duration(p.runMin)} to ${duration(p.runMax ?? p.runMin)}`
  const directionBlocks = directions
    .map(
      (p) => `<section class="dir"><h2>${esc(patternTitle(feed, p))}</h2>
      <dl class="mini"><div><dt>Stops</dt><dd>${p.stops.length}</dd></div><div><dt>Scheduled trips in the file</dt><dd>${p.trips.length}</dd></div><div><dt>End-to-end time</dt><dd>${esc(
        run(p) || 'not given',
      )}</dd></div>${p.headsign ? `<div><dt>Destination shown</dt><dd>${esc(p.headsign)}</dd></div>` : ''}</dl>
      ${stopList(lf, p)}
      ${patternTimetable(feed, p)}
      ${tripsTable(feed, p)}</section>`,
    )
    .join('')
  const otherBlocks = others.length
    ? `<h2>Shorter and other runs</h2>${others
        .map(
          (p) =>
            `<details><summary>${esc(patternTitle(feed, p))}: ${p.stops.length} stops, ${p.trips.length} trip${p.trips.length === 1 ? '' : 's'}</summary>${stopList(
              lf,
              p,
            )}${patternTimetable(feed, p)}${tripsTable(feed, p)}</details>`,
        )
        .join('')}`
    : ''
  const agency = feed.agencies.find((a) => !route.agencyId || a.agency_id === route.agencyId)
  const body = `${tabs('transit')}<p class="crumbs"><a href="${transitPath}">Transit</a> › <a href="${transitCityPath(lf.source.city)}">${esc(
    cityName,
  )}</a> › ${esc(routeName(route))}</p>
    <h1><span class="swatch" style="background:${routeColor(route)}" aria-hidden="true"></span>${esc(routeName(route))}</h1>
    <p class="badges"><span class="tag">${esc(MODE_LABEL[lf.source.mode])}</span> <span class="tag">${esc(lf.source.operator)}</span></p>
    ${validityNote(lf, today)}
    ${lineSvg(feed, route, main)}
    ${directionBlocks}
    ${otherBlocks}
    ${lf.source.mode !== 'bus' ? fareMatrix(feed, main.stops) : ''}
    ${lineFuture(feed, main)}
    <h2>Raw records</h2>
    ${rawTable(route.raw, 'Route record as published (routes.txt)')}
    ${agency ? rawTable(agency, 'Operator record as published (agency.txt)') : ''}
    ${attributionBlock([lf])}`
  return layout({
    meta: meta(
      linePath(lf.source.id, route),
      `${routeName(route)}: stations, timetable${lf.source.mode !== 'bus' ? ' and fares' : ''}`,
      `${routeName(route)} in ${cityName}: every stop in order, first and last ${lf.source.mode === 'bus' ? 'buses' : 'trains'}, departures by hour, from ${lf.source.operator}’s official data.`,
    ),
    active: transitPath,
    body,
  })
}

// ---------------------------------------------------------------- station / stop

interface Visit {
  route: CompiledRoute
  pattern: CompiledPattern
  index: number
}

export function visitsAt(feed: CompiledFeed, stationId: string): Visit[] {
  const out: Visit[] = []
  for (const route of feed.routes)
    for (const pattern of route.patterns)
      pattern.stops.forEach((k, index) => {
        if (stationOf(feed, k).id === stationId) out.push({ route, pattern, index })
      })
  return out
}

/** Exact departure board for one station, grouped by route, destination and service. */
function exactBoard(feed: CompiledFeed, visits: Visit[]): string {
  // Group by route + final destination name.
  const groups = new Map<string, { route: CompiledRoute; dest: string; items: Visit[] }>()
  for (const v of visits) {
    if (v.index === v.pattern.stops.length - 1) continue // arrivals at the terminus are not departures
    const dest = stationOf(feed, v.pattern.stops[v.pattern.stops.length - 1]).name
    const key = `${v.route.id}|${dest}`
    const g = groups.get(key) ?? { route: v.route, dest, items: [] }
    g.items.push(v)
    groups.set(key, g)
  }
  if (groups.size === 0) return '<p class="muted">Trains end here; the file lists no departures from this station.</p>'
  return [...groups.values()]
    .sort((a, b) => b.items.reduce((n, v) => n + v.pattern.trips.length, 0) - a.items.reduce((n, v) => n + v.pattern.trips.length, 0))
    .map((g) => {
      const all = g.items.flatMap((v) => v.pattern.trips.map((t) => ({ v, t })))
      const svcs = servicesUsed(feed, all.map((x) => x.t))
      return `<section class="dir"><h3><span class="swatch" style="background:${routeColor(g.route)}" aria-hidden="true"></span>${esc(
        routeName(g.route),
      )} towards ${esc(g.dest)}</h3>${svcs
        .map((svc) => {
          const si = serviceIndex(feed, svc)
          const mine = all.filter((x) => x.t.service === si)
          const times = mine.filter((x) => !x.t.freq).map((x) => timeAt(x.v.pattern, x.t, x.v.index)).filter((x): x is number => x !== null)
          const blank = mine.filter((x) => timeAt(x.v.pattern, x.t, x.v.index) === null).length
          const freq = mine.filter((x) => x.t.freq && timeAt(x.v.pattern, x.t, x.v.index) !== null)
          return `<h4>${esc(serviceLabel(svc))} <small class="muted">(${esc(serviceRange(svc))})</small></h4>${hourBoard(times, `Departures towards ${g.dest}`)}${
            blank ? `<p class="nv">${blank === 1 ? '1 trip passes' : `${blank} trips pass`} without a published time here.</p>` : ''
          }${freq.length ? `<ul class="plain">${freq.map((x) => `<li>${esc(freqText(x.t, tripOffsets(x.v.pattern, x.t)[x.v.index]))}</li>`).join('')}</ul>` : ''}`
        })
        .join('')}</section>`
    })
    .join('')
}

/** Bus stops: which routes call here, their first and last departures from the start, and the typical time to here. */
function busBoard(feed: CompiledFeed, visits: Visit[]): string {
  const rows = visits
    .filter((v) => v.index < v.pattern.stops.length - 1)
    .map((v) => {
      const p = v.pattern
      const starts = p.trips.map((t) => t.start)
      const off = p.offsets[v.index]
      return `<tr><td><a href="${linePath(feed.id, v.route)}">${esc(routeName(v.route))}</a></td><td>${esc(
        stationOf(feed, p.stops[p.stops.length - 1]).name,
      )}</td><td>${p.trips.length}</td><td>${esc(clock(Math.min(...starts)))} / ${esc(clock(Math.max(...starts)))} from ${esc(
        stationOf(feed, p.stops[0]).name,
      )}</td><td>${off === null ? '<span class="nv">not given</span>' : esc(duration(off))}</td></tr>`
    })
    .join('')
  if (!rows) return '<p class="muted">Buses end here; the file lists no departures from this stop.</p>'
  return `<div class="table-wrap"><table><thead><tr><th>Route</th><th>Towards</th><th>Scheduled trips</th><th>First / last departure from the start</th><th>Typical time from the start to here</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="muted">For buses the operator’s file gives each trip’s timings; Bharat Build shows the first and last departures from the start of the route and the median time to this stop, not a minute-by-minute board.</p>`
}

export function transitStopPage(lf: LoadedFeed, station: CompiledStop, today: string, cityName: string): string {
  const feed = lf.data
  const visits = visitsAt(feed, station.id)
  const routes = [...new Map(visits.map((v) => [v.route.id, v.route])).values()]
  const platforms = feed.stops.filter((s) => s.parent === station.id)
  const coords =
    station.lat !== null && station.lon !== null
      ? `<a href="https://www.openstreetmap.org/?mlat=${station.lat}&amp;mlon=${station.lon}#map=17/${station.lat}/${station.lon}" rel="noopener" target="_blank">${station.lat}, ${station.lon}</a> (operator’s coordinates)`
      : '<span class="nv">not given</span>'
  const access =
    station.wheelchair === '1' ? 'Step-free boarding listed by the operator' : station.wheelchair === '2' ? 'Operator lists no step-free boarding' : null
  const neighbours = visits
    .map((v) => {
      const prev = v.index > 0 ? stationOf(feed, v.pattern.stops[v.index - 1]) : null
      const next = v.index < v.pattern.stops.length - 1 ? stationOf(feed, v.pattern.stops[v.index + 1]) : null
      return { prev, next }
    })
    .flatMap((x) => [x.prev, x.next])
    .filter((s): s is CompiledStop => !!s)
  const uniqueNeighbours = [...new Map(neighbours.map((s) => [s.id, s])).values()]
  const kind = lf.source.mode === 'bus' ? 'Bus stop' : 'Station'
  const body = `${tabs('transit')}<p class="crumbs"><a href="${transitPath}">Transit</a> › <a href="${transitCityPath(lf.source.city)}">${esc(
    cityName,
  )}</a> › ${esc(station.name)}</p>
    <h1>${stopNames(station)}</h1>
    <p class="badges"><span class="tag">${esc(kind)}</span> <span class="tag">${esc(lf.source.operator)}</span></p>
    ${validityNote(lf, today)}
    <dl class="facts">
      <div><dt>Lines and routes</dt><dd>${routes.map((r) => `<a href="${linePath(feed.id, r)}">${esc(routeName(r))}</a>`).join(', ')}</dd></div>
      <div><dt>Location</dt><dd>${coords}</dd></div>
      ${station.code ? `<div><dt>Stop code</dt><dd>${esc(station.code)}</dd></div>` : ''}
      ${access ? `<div><dt>Accessibility</dt><dd>${esc(access)}</dd></div>` : ''}
      ${uniqueNeighbours.length ? `<div><dt>Next stops</dt><dd>${uniqueNeighbours.map((s) => `<a href="${stopPath(feed.id, s)}">${esc(s.name)}</a>`).join(', ')}</dd></div>` : ''}
      ${platforms.length ? `<div><dt>Platforms and entrances in the file</dt><dd>${platforms.map((p) => esc(p.name)).join(', ')}</dd></div>` : ''}
    </dl>
    <h2>${feed.exactTimes ? 'Departures' : 'Routes calling here'}</h2>
    ${feed.exactTimes ? exactBoard(feed, visits) : busBoard(feed, visits)}
    ${
      station.lat !== null && station.lon !== null && feed.exactTimes
        ? futureSection(
            'Coming near this station',
            projectsNearPoints([[station.lat, station.lon]], 1.5).map((n) => n.project),
            'No tracked metro, rail or high-speed rail project comes within 1.5 km of this station.',
          )
        : ''
    }
    <h2>Raw records</h2>
    ${rawTable(station.raw, 'Stop record as published (stops.txt)')}
    ${platforms.map((p) => rawTable(p.raw, `Platform record ${p.id} (stops.txt)`)).join('')}
    ${attributionBlock([lf])}`
  return layout({
    meta: meta(
      stopPath(feed.id, station),
      `${station.name} ${kind.toLowerCase()}: ${feed.exactTimes ? 'first and last trains, timetable' : 'bus routes and timings'}`,
      `${station.name}, ${cityName}: ${feed.exactTimes ? 'every departure by hour, first and last trains' : 'bus routes calling here and their timings'}, from ${lf.source.operator}’s official data.`,
    ),
    active: transitPath,
    body,
  })
}

/** Stations (parents, or stops with no parent) that at least one trip uses. */
export function usedStations(feed: CompiledFeed): CompiledStop[] {
  const used = new Map<string, CompiledStop>()
  for (const r of feed.routes) for (const p of r.patterns) for (const k of p.stops) {
    const s = stationOf(feed, k)
    used.set(s.id, s)
  }
  return [...used.values()]
}

// ---------------------------------------------------------------- sources

export function transitSourcesPage(feeds: LoadedFeed[], today: string): string {
  const liveBlocks = TRANSIT_FEEDS.map((s) => {
    const lf = feeds.find((f) => f.source.id === s.id)
    if (!lf) {
      return `<section class="card"><h2>${esc(s.cityName)} ${esc(MODE_LABEL[s.mode].toLowerCase())}: ${esc(s.operator)}</h2>
        <p class="badges"><span class="st st-planned"><i aria-hidden="true"></i>Official, needs a request</span></p>
        <p>${esc(s.fetch.kind === 'request' ? s.fetch.how : '')} <a href="${esc(s.officialPage)}" rel="noopener" target="_blank">Operator’s open data page</a></p>
        <p class="muted">Terms: ${esc(s.termsSummary)}</p></section>`
    }
    const d = lf.data
    const src = d.source
    return `<section class="card"><h2>${esc(s.cityName)} ${esc(MODE_LABEL[s.mode].toLowerCase())}: ${esc(s.operator)}</h2>
      ${validityNote(lf, today)}
      <dl class="mini">
        <div><dt>Operator’s open data page</dt><dd><a href="${esc(s.officialPage)}" rel="noopener" target="_blank">${esc(s.officialPage)}</a></dd></div>
        <div><dt>Terms</dt><dd>${esc(s.termsSummary)} <a href="${esc(s.termsUrl)}" rel="noopener" target="_blank">Read the terms</a></dd></div>
        <div><dt>Credit asked for</dt><dd>“${esc(s.attribution)}”</dd></div>
        <div><dt>File fetched from</dt><dd>${esc(src.finalUrl ?? src.requestedUrl ?? 'added by hand')}</dd></div>
        <div><dt>Fetched</dt><dd>${esc(src.fetchedAt.replace('T', ' ').slice(0, 16))} UTC</dd></div>
        ${src.httpLastModified ? `<div><dt>File last changed on the operator’s server</dt><dd>${esc(src.httpLastModified)}</dd></div>` : ''}
        ${src.bytes ? `<div><dt>Size</dt><dd>${(src.bytes / 1024).toFixed(0)} KB</dd></div>` : ''}
        ${src.sha256 ? `<div><dt>SHA-256</dt><dd><code class="hash">${esc(src.sha256)}</code></dd></div>` : ''}
        ${src.lastAttempt ? `<div><dt>Newest fetch attempt</dt><dd class="nv">Failed on ${esc(src.lastAttempt.at.slice(0, 10))} (${esc(src.lastAttempt.error)}); the previous file is still used.</dd></div>` : ''}
      </dl>
      <p><a class="btn ghost" href="${TRANSIT_RAW_BASE}/${esc(s.id)}.zip">Download the exact official file used</a></p>
      ${d.feedInfo ? rawTable(d.feedInfo, 'Feed information as published (feed_info.txt)') : ''}
      ${rowsTable(d.agencies, 'Operator records (agency.txt)')}
      <details><summary>Files in the feed</summary><div class="table-wrap"><table><thead><tr><th>File</th><th>Rows</th></tr></thead><tbody>${d.files
        .map((f) => `<tr><td><code>${esc(f.name)}</code></td><td>${f.rows}</td></tr>`)
        .join('')}</tbody></table></div></details>
      <details><summary>Service calendars (${d.services.length})</summary><div class="table-wrap"><table><thead><tr><th>service_id</th><th>Days</th><th>Valid</th><th>Extra dates</th><th>Removed dates</th></tr></thead><tbody>${d.services
        .map(
          (sv) =>
            `<tr><td><code>${esc(sv.id)}</code></td><td>${esc(daysLabel(sv.days))}</td><td>${esc(serviceRange(sv))}</td><td>${esc(
              sv.added.map(formatDate).join(', '),
            )}</td><td>${esc(sv.removed.map(formatDate).join(', '))}</td></tr>`,
        )
        .join('')}</tbody></table></div></details>
      </section>`
  }).join('')
  const gaps = TRANSIT_GAPS.map(
    (g) => `<li><b>${esc(g.cityName)} (${esc(g.modes.map((m) => MODE_LABEL[m]).join(', '))}):</b> ${esc(GAP_LABEL[g.status])}. ${esc(g.note)} <span class="muted">Checked ${esc(
      formatDate(g.checkedOn),
    )}${
      g.checkedWhere.length
        ? `: ${g.checkedWhere.map((w) => `<a href="${esc(w.url)}" rel="noopener" target="_blank">${esc(w.label)}</a>`).join(', ')}`
        : ' by searching operator sites and open data portals'
    }.</span></li>`,
  ).join('')
  const body = `${tabs('transit')}<p class="crumbs"><a href="${transitPath}">Transit</a> › Sources</p>
    <h1>Transit data sources</h1>
    <section class="intro"><p>Bharat Build uses only timetables that operators or governments publish themselves, under terms that allow reuse with credit. A free weekly job downloads each file untouched and keeps a copy with its fetch date and fingerprint (SHA-256). The pages are then built from that file: values are copied and grouped, never estimated.</p>
    <p>Where an operator publishes nothing, or the file is old, the pages say so. Bus stop pages show first and last departures from the start of each route and the median time to the stop, labelled as such, rather than a minute-by-minute board.</p></section>
    <div class="cards">${liveBlocks}</div>
    <h2>Every running metro: whose words, and what we may reuse</h2>
    <p>For each system, we read the operator’s own website terms on ${esc(formatDate(METRO_CHECKED))}. Where the terms forbid copying, the city page names the lines and end stations only, as plain facts read on the operator’s site, and sends people to the operator for times. Station lists and timetables are copied only where the terms allow it.</p>
    <div class="table-wrap"><table><thead><tr><th>System</th><th>Operator</th><th>Reuse terms</th><th>Lines read on</th></tr></thead><tbody>${METRO_SYSTEMS.map(
      (m) =>
        `<tr><td><a href="${transitCityPath(m.city)}">${esc(m.system)}</a></td><td>${m.website ? ext(m.website, m.operator) : esc(m.operator)}</td><td><span class="st ${REUSE_TONE[m.reuse]}"><i aria-hidden="true"></i>${esc(
          REUSE_LABEL[m.reuse],
        )}</span>${m.termsUrl ? ` ${ext(m.termsUrl, 'terms')}` : ''}</td><td>${
          [...new Set(m.lines.map((l) => l.source))].map((u, i) => ext(u, `page ${i + 1}`)).join(', ') || (m.feedId ? 'open GTFS file, above' : '—')
        }</td></tr>`,
    ).join('')}</tbody></table></div>
    <h2>Not available as official open data</h2>
    <ul class="plain">${gaps}</ul>
    <p class="muted">Know of an official open feed we missed? <a href="${REPO_URL}/issues/new" rel="noopener" target="_blank">Tell us</a>.</p>`
  return layout({
    meta: meta(
      transitSourcesPath,
      'Transit data sources and licences',
      'Which official transit feeds Bharat Build uses, their licences and credits, when each was fetched, and which cities have no official open data.',
    ),
    active: transitPath,
    body,
  })
}

// ---------------------------------------------------------------- site wiring

export interface TransitPage {
  path: string
  html: string
}

export function transitPages(feeds: LoadedFeed[], today: string, nearbyCities: Set<string> = new Set()): TransitPage[] {
  const pages: TransitPage[] = [
    { path: transitPath, html: transitIndexPage(feeds, today) },
    { path: transitSourcesPath, html: transitSourcesPage(feeds, today) },
  ]
  for (const city of transitCities(feeds)) {
    if (city.id === 'india') continue
    pages.push({ path: transitCityPath(city.id), html: transitCityPage(city, today, nearbyCities.has(city.id)) })
    for (const lf of city.live) {
      for (const route of lf.data.routes) pages.push({ path: linePath(lf.source.id, route), html: transitLinePage(lf, route, today, city.name) })
      for (const st of usedStations(lf.data)) pages.push({ path: stopPath(lf.source.id, st), html: transitStopPage(lf, st, today, city.name) })
    }
  }
  const seen = new Set<string>()
  for (const p of pages) {
    if (seen.has(p.path)) throw new Error(`Two transit pages share the path ${p.path}`)
    seen.add(p.path)
  }
  return pages
}

export interface SearchEntry {
  n: string
  t: string
  c: string
  u: string
}

export function transitSearchIndex(feeds: LoadedFeed[]): SearchEntry[] {
  const out: SearchEntry[] = []
  for (const city of transitCities(feeds)) {
    if (city.id !== 'india') out.push({ n: city.name, t: 'City', c: city.state || 'India', u: transitCityPath(city.id) })
    for (const m of city.metros) {
      out.push({ n: m.system, t: m.kind === 'rapid-rail' ? 'Rapid rail' : 'Metro system', c: city.name, u: transitCityPath(city.id) })
      for (const l of m.lines) out.push({ n: `${l.name} · ${l.ends.join(' – ')}`, t: `${m.system} line`, c: city.name, u: transitCityPath(city.id) })
    }
    for (const lf of city.live) {
      for (const r of lf.data.routes) out.push({ n: routeName(r), t: `${MODE_LABEL[lf.source.mode]} line`, c: city.name, u: linePath(lf.source.id, r) })
      for (const s of usedStations(lf.data))
        out.push({
          n: [s.name, ...Object.values(s.names ?? {})].join(' · '),
          t: lf.source.mode === 'bus' ? 'Bus stop' : `${MODE_LABEL[lf.source.mode]} station`,
          c: city.name,
          u: stopPath(lf.source.id, s),
        })
    }
  }
  return out
}

/** Lines for the map: one simplified line per direction-pair, with a link to the line page. */
export function transitMapLines(feeds: LoadedFeed[]) {
  return feeds
    .filter((f) => f.data.exactTimes)
    .flatMap((lf) =>
      lf.data.routes.map((r) => {
        const p = r.patterns[0]
        const line = p.shape ?? p.stops.map((k) => lf.data.stops[k]).filter((s) => s.lat !== null).map((s) => [s.lat, s.lon] as [number, number])
        return {
          name: routeName(r),
          operator: lf.source.operator,
          color: r.color && /^[0-9a-f]{6}$/i.test(r.color) ? `#${r.color}` : null,
          url: linePath(lf.source.id, r),
          line,
          stations: p.stops.map((k) => stationOf(lf.data, k)).filter((s) => s.lat !== null).map((s) => ({ name: s.name, at: [s.lat, s.lon], url: stopPath(lf.source.id, s) })),
        }
      }),
    )
}
