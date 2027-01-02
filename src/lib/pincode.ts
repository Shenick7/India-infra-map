/**
 * Mera pin code: type a pin code, see the nearest metro station, railway station and airport,
 * and the tracked projects being built near it.
 *
 * Sources, all open and credited on the page:
 * - Pin code locations: India Post's All India Pincode Directory on data.gov.in (GODL-India),
 *   saved by scripts/pincode/fetch-pincodes.mjs. A pin code's location is the average of its
 *   post offices' listed coordinates, after dropping any more than 40 km from their median.
 * - Metro stations: the running stations on Station ke paas (src/data/stationNearby.json, OSM).
 * - Railway stations and airports: OpenStreetMap (src/data/pinPlaces.json, ODbL).
 * Distances are straight lines, not road or rail distances.
 */
import pincodesRaw from '../data/pincodes.json?raw'
import pinPlacesRaw from '../data/pinPlaces.json?raw'
import stationNearbyRaw from '../data/stationNearby.json?raw'
import { PROJECTS } from '../data/projects'
import type { LatLng, Project } from '../data/types'
import { formatDate } from './insights'
import { distanceToCorridorKm, haversineKm } from './geo'
import { SITE_URL } from './share'
import { esc, layout } from './staticPages'

export const pincodePath = '/pincode'
export const pinDataDir = '/pin'

/** Projects count as near when their indicative line passes within this many km. */
export const PROJECT_NEAR_KM = 50
/** Beyond this, the page says there is no running metro nearby instead of naming one. */
export const METRO_MAX_KM = 40

export type PinRow = [string, number | null, number | null, string, string, number, number]
export interface PinFile {
  source: string
  sourceUrl: string
  licence: string
  licenceUrl: string
  datasetUpdated: string | null
  fetched: string | null
  rowsRead: number
  rowsInDataset: number
  pinCodes: number
  pinCodesWithoutLocation: number
  pointsDroppedOver40KmFromMedian: number
  pins: PinRow[]
}

export interface Place {
  name: string
  lat: number
  lon: number
  extra: string
}

/** What the page shows for one pin code. Short keys keep the files small. */
export interface PinAnswer {
  /** district, state */
  d: string
  s: string
  /** post offices with this pin code */
  o: number
  /** approximate location, or null when India Post lists no usable coordinates */
  ll: LatLng | null
  /** nearest metro, railway station, airport: [name, extra, km] */
  m?: [string, string, number]
  r?: [string, string, number]
  a?: [string, string, number]
  /** projects being built nearby: [id, name, status, target, km] */
  p?: [string, string, string, string, number][]
}

export const PINS = JSON.parse(pincodesRaw) as PinFile

interface PinPlacesFile {
  source: string
  licence: string
  licenceUrl: string
  copyright: string
  osmBase: string
  railStations: [string, number, number, string][]
  airports: [string, number, number, string][]
}
const pinPlaces = JSON.parse(pinPlacesRaw) as PinPlacesFile
const stationNearby = JSON.parse(stationNearbyRaw) as { cities: { stations: { name: string; lat: number; lon: number; network: string }[] }[] }

export function metroStations(): Place[] {
  const out: Place[] = []
  for (const city of stationNearby.cities)
    for (const s of city.stations) out.push({ name: s.name, lat: s.lat, lon: s.lon, extra: s.network })
  return out
}

export function railStations(): Place[] {
  return pinPlaces.railStations.map(([name, lat, lon, ref]) => ({ name, lat, lon, extra: ref }))
}

export function airports(): Place[] {
  return pinPlaces.airports.map(([name, lat, lon, iata]) => ({ name, lat, lon, extra: iata }))
}

/** A coarse grid so each nearest-place search looks at a few cells, not every station. */
export class PlaceIndex {
  private cells = new Map<string, Place[]>()
  private places: Place[]
  private cellDeg: number
  constructor(places: Place[], cellDeg = 0.5) {
    this.places = places
    this.cellDeg = cellDeg
    for (const p of places) {
      const k = this.key(p.lat, p.lon)
      const list = this.cells.get(k)
      if (list) list.push(p)
      else this.cells.set(k, [p])
    }
  }
  private key(lat: number, lon: number) {
    return `${Math.floor(lat / this.cellDeg)},${Math.floor(lon / this.cellDeg)}`
  }
  nearest(pt: LatLng, maxKm = Infinity): { place: Place; km: number } | null {
    if (!this.places.length) return null
    const cy = Math.floor(pt[0] / this.cellDeg)
    const cx = Math.floor(pt[1] / this.cellDeg)
    let best: { place: Place; km: number } | null = null
    // Widen ring by ring; a ring at distance r cells is at least (r-1)*cellDeg*~100 km away.
    for (let r = 0; r < 60; r++) {
      const ringMinKm = Math.max(0, (r - 1) * this.cellDeg * 100)
      if (best && best.km < ringMinKm) break
      if (ringMinKm > maxKm) break
      for (let y = cy - r; y <= cy + r; y++)
        for (let x = cx - r; x <= cx + r; x++) {
          if (Math.max(Math.abs(y - cy), Math.abs(x - cx)) !== r) continue
          for (const p of this.cells.get(`${y},${x}`) ?? []) {
            const km = haversineKm(pt, [p.lat, p.lon])
            if (!best || km < best.km) best = { place: p, km }
          }
        }
    }
    return best && best.km <= maxKm ? best : null
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10

function comingProjects(): Project[] {
  return PROJECTS.filter((p) => p.status !== 'Operational')
}

export function projectsNear(pt: LatLng, projects = comingProjects(), km = PROJECT_NEAR_KM) {
  const out: { project: Project; km: number }[] = []
  for (const project of projects) {
    const lines = project.segments ?? [project.waypoints]
    const d = Math.min(...lines.map((l) => distanceToCorridorKm(pt, l)))
    if (d <= km) out.push({ project, km: d })
  }
  return out.sort((a, b) => a.km - b.km)
}

export function answerFor(row: PinRow, idx: { metro: PlaceIndex; rail: PlaceIndex; air: PlaceIndex }, projects = comingProjects()): PinAnswer {
  const [, lat, lon, d, s, o] = row
  const ans: PinAnswer = { d, s, o, ll: lat == null || lon == null ? null : [lat, lon] }
  if (!ans.ll) return ans
  const m = idx.metro.nearest(ans.ll, METRO_MAX_KM)
  if (m) ans.m = [m.place.name, m.place.extra, round1(m.km)]
  const r = idx.rail.nearest(ans.ll)
  if (r) ans.r = [r.place.name, r.place.extra, round1(r.km)]
  const a = idx.air.nearest(ans.ll)
  if (a) ans.a = [a.place.name, a.place.extra, round1(a.km)]
  const near = projectsNear(ans.ll, projects).slice(0, 6)
  if (near.length) ans.p = near.map(({ project, km }) => [project.id, project.shortName || project.name, project.status, project.expectedOpening, round1(km)])
  return ans
}

/** One JSON file per first three digits, so the page loads a few kilobytes per search. */
export function pinFiles(file: PinFile = PINS): Map<string, Record<string, PinAnswer>> {
  const idx = { metro: new PlaceIndex(metroStations()), rail: new PlaceIndex(railStations()), air: new PlaceIndex(airports(), 2) }
  const projects = comingProjects()
  const out = new Map<string, Record<string, PinAnswer>>()
  for (const row of file.pins) {
    const prefix = row[0].slice(0, 3)
    let group = out.get(prefix)
    if (!group) out.set(prefix, (group = {}))
    group[row[0]] = answerFor(row, idx, projects)
  }
  return out
}

const num = (n: number) => n.toLocaleString('en-IN')

export function pincodePage(file: PinFile = PINS): string {
  const ready = file.pins.length > 0
  const osmDate = formatDate(String(pinPlaces.osmBase).slice(0, 10))
  const body = `
    <section class="pin-hero">
      <p class="eyebrow">Mera pin code</p>
      <h1>What's near your pin code, aaj aur kal</h1>
      <p class="lede">Type a six-digit pin code to see the nearest metro station, railway station and airport running today, and the tracked projects being built near it.</p>
      <form id="pin-form" class="pin-form" role="search" autocomplete="off">
        <label for="pin-q">Pin code</label>
        <input id="pin-q" name="pin" inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" placeholder="635802" required />
        <button type="submit">Show</button>
      </form>
      <div id="pin-out" class="pin-out" aria-live="polite">${ready ? '' : '<p class="muted">The pin code list is still being loaded from India Post. Please check back soon.</p>'}</div>
    </section>
    <section class="pin-notes">
      <h2>How to read this</h2>
      <ul>
        <li>A pin code covers an area, not a point. Its location here is the average of its post offices' coordinates as India Post lists them, after leaving out any more than 40 km from the rest.</li>
        <li>Distances are straight lines on the map, not by road or rail.</li>
        <li>Metro stations are the running stations listed on Station ke paas. A metro more than ${METRO_MAX_KM} km away is not named.</li>
        <li>Railway stations are places OpenStreetMap maps as a railway station, so a few may be small or have few trains. Airports are those with an IATA code on OpenStreetMap, so some may have no scheduled flights.</li>
        <li>Projects are those on Bharat Build's tracker that are not fully open and whose indicative line passes within ${PROJECT_NEAR_KM} km. Targets are not guarantees.</li>
      </ul>
    </section>
    <section class="pin-sources">
      <h2>Where this comes from</h2>
      <ul>
        <li>Pin codes: <a href="${esc(file.sourceUrl)}" rel="noopener" target="_blank">${esc(file.source)}</a>${file.datasetUpdated ? `, last updated by India Post on ${esc(formatDate(String(file.datasetUpdated).slice(0, 10)))}` : ''}${file.fetched ? `, read ${esc(formatDate(file.fetched))}` : ''}. Licence: <a href="${esc(file.licenceUrl)}" rel="noopener" target="_blank">${esc(file.licence)}</a>.${ready ? ` ${num(file.pinCodes)} pin codes from ${num(file.rowsRead)} post offices; ${num(file.pinCodesWithoutLocation)} have no usable location in the directory, so no distances are shown for them.` : ''}</li>
        <li>Railway stations and airports: © <a href="${esc(pinPlaces.copyright)}" rel="noopener" target="_blank">OpenStreetMap contributors</a>, <a href="${esc(pinPlaces.licenceUrl)}" rel="noopener" target="_blank">ODbL</a>, data as of ${esc(osmDate)}.</li>
        <li>Metro stations: <a href="/station-ke-paas">Station ke paas</a>, from OpenStreetMap.</li>
        <li>Projects: Bharat Build's <a href="/projects">verified tracker</a>, where every figure links to its source. For every nearby project, a radius and a shareable list, open <a href="/near-me">Projects near me</a>.</li>
      </ul>
    </section>
    <script>${PINCODE_JS}</script>`
  return layout({
    meta: {
      path: pincodePath,
      title: 'Mera pin code: nearest metro, railway station and airport, and projects coming | Bharat Build',
      description: 'Type your pin code to see the nearest metro station, railway station and airport running today, and the projects being built near you, from India Post and OpenStreetMap data.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build',
    },
    active: pincodePath,
    body,
  })
}

// Client script: loads /pin/<first three digits>.json and fills #pin-out. No data leaves the browser.
export const PINCODE_JS = `(function(){
var f=document.getElementById('pin-form'),q=document.getElementById('pin-q'),o=document.getElementById('pin-out');
if(!f||!q||!o)return;
var cache={};
function e(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function km(n){return n<1?'under 1 km':(n<10?n.toFixed(1):Math.round(n))+' km'}
function row(label,v,none){return '<li><span class="pin-k">'+label+'</span> '+(v?'<b>'+e(v[0])+'</b>'+(v[1]?' <span class="muted">'+e(v[1])+'</span>':'')+' · '+km(v[2]):'<span class="muted">'+none+'</span>')+'</li>'}
function show(pin,a){
 if(!a){o.innerHTML='<p>No post office with pin code '+e(pin)+' is in India Post\\'s directory.</p>';return}
 var h='<h2>'+e(pin)+' · '+e(a.d)+', '+e(a.s)+'</h2><p class="muted">'+a.o+' post office'+(a.o===1?'':'s')+' use this pin code.</p>';
 if(!a.ll){o.innerHTML=h+'<p>India Post lists no usable location for this pin code, so distances can\\'t be worked out.</p>';return}
 h+='<h3>Aaj · running today</h3><ul class="pin-list">'+row('Metro',a.m,'No running metro within ${METRO_MAX_KM} km')+row('Railway station',a.r,'None found')+row('Airport',a.a,'None found')+'</ul>';
 h+='<h3>Kal · being built nearby</h3>';
 if(a.p&&a.p.length){h+='<ul class="pin-list">'+a.p.map(function(p){return '<li><a href="/projects/'+e(p[0])+'">'+e(p[1])+'</a> <span class="status">'+e(p[2])+'</span> · '+km(p[4])+'<br><span class="muted">'+e(p[3])+'</span></li>'}).join('')+'</ul>'}
 else h+='<p class="muted">No tracked project within ${PROJECT_NEAR_KM} km.</p>';
 h+='<p><a href="/near-me?pin='+e(pin)+'&km=50">See every project near this PIN code</a></p>';
 h+='<p class="muted">Straight-line distances from the pin code\\'s approximate location ('+a.ll[0].toFixed(3)+', '+a.ll[1].toFixed(3)+').</p>';
 o.innerHTML=h;
}
function go(pin){
 if(!/^[1-9][0-9]{5}$/.test(pin)){o.innerHTML='<p>Please type a six-digit pin code, like 635802.</p>';return}
 var pre=pin.slice(0,3);
 if(history.replaceState)history.replaceState(null,'','?pin='+pin);
 if(cache[pre])return show(pin,cache[pre][pin]);
 o.innerHTML='<p class="muted">Looking up '+e(pin)+'…</p>';
 fetch('${pinDataDir}/'+pre+'.json').then(function(r){return r.ok?r.json():{}}).then(function(j){cache[pre]=j;show(pin,j[pin])}).catch(function(){o.innerHTML='<p>Couldn\\'t load the pin code list. Please try again.</p>'});
}
f.addEventListener('submit',function(ev){ev.preventDefault();go(q.value.trim())});
var p=new URLSearchParams(location.search).get('pin');if(p){q.value=p;go(p)}
})()`

export const PINCODE_CSS = `
.pin-form{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0}
.pin-form input{font-size:1.2rem;padding:8px 10px;width:9ch;letter-spacing:.08em}
.pin-form button{font-size:1rem;padding:8px 14px}
.pin-list{list-style:none;padding:0}
.pin-list li{padding:6px 0;border-bottom:1px solid rgba(127,127,127,.2)}
.pin-k{display:inline-block;min-width:9.5em;color:inherit;opacity:.75}
`

