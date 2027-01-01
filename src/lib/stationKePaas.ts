/**
 * /station-ke-paas: useful places near each metro station, from OpenStreetMap.
 * Plain HTML pages; the station search uses the shared table filter in static.js (data-filter),
 * so the full list is readable without JavaScript.
 *
 * Data: src/data/stationNearby.json, trimmed from the raw OSM files on branch bb-data-raw by
 * scripts/station-ke-paas/trim.ts with the rules in src/data/stationNearbyRules.ts.
 */
import { METRO_SYSTEMS } from '../data/metroSystems'
import {
  KIND_LABEL,
  KIND_ORDER,
  groupByKind,
  osmUrl,
  type NearbyCity,
  type NearbyPlace,
  type NearbyStation,
  type PlaceKind,
  type StationNearbyFile,
} from '../data/stationNearbyRules'
import { formatDate } from './insights'
import { SITE_URL } from './share'
import { REPO_URL } from './text'
import { esc, layout, sideTabs } from './staticPages'

export const stationKePaasPath = '/station-ke-paas'
export const stationKePaasCityPath = (city: string) => `${stationKePaasPath}/${city}`
const transitCityLink = (city: string) => `/transit/${city}`

export const OSM_COPYRIGHT = 'https://www.openstreetmap.org/copyright'
export const ODBL_URL = 'https://opendatacommons.org/licenses/odbl/1-0/'
export const DATA_FILE_URL = `${REPO_URL}/blob/main/src/data/stationNearby.json`
export const RAW_URL = `${REPO_URL}/tree/bb-data-raw`

function ext(url: string, label: string): string {
  return `<a href="${esc(url)}" rel="noopener" target="_blank">${esc(label)}</a>`
}

/** "2026-12-31T09:21:07Z" → "31 Dec 2026". */
function osmDate(file: StationNearbyFile): string {
  return formatDate((file.osmBase || file.fetched).slice(0, 10))
}

export function placeCount(station: NearbyStation): number {
  return station.places.length + Object.values(station.more ?? {}).reduce((n, k) => n + (k ?? 0), 0)
}

/** Kinds that appear anywhere in a city, in display order. */
export function kindsIn(city: NearbyCity): PlaceKind[] {
  const seen = new Set(city.stations.flatMap((s) => s.places.map((p) => p.k)))
  return KIND_ORDER.filter((k) => seen.has(k))
}

/** Words the search box matches for a station: its names, network and the places near it. */
export function searchText(station: NearbyStation): string {
  return [station.name, station.en ?? '', station.network ?? '', ...station.places.flatMap((p) => [p.n, p.en ?? ''])]
    .join(' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function credit(file: StationNearbyFile): string {
  return `<section class="credits skp-credit"><h2>Where this comes from</h2>
    <p>Places and stations are from <b>OpenStreetMap</b>, the free map made by volunteers: <a href="${OSM_COPYRIGHT}" rel="noopener" target="_blank">© OpenStreetMap contributors</a>. Read from OpenStreetMap on ${esc(
      osmDate(file),
    )} (map data as of ${esc(file.osmBase || file.fetched)}) with the Overpass queries ${ext(`${RAW_URL}`, 'stations.ql and near.ql')}.</p>
    <p>OpenStreetMap is edited by the public, so it <b>may be incomplete or out of date</b>: a place can be missing, closed or in a slightly different spot, and a station can be mapped before it opens. Check on the ground, or with the operator, before you rely on it.</p>
    <p>The trimmed data behind these pages, ${ext(DATA_FILE_URL, 'src/data/stationNearby.json')}, is derived from OpenStreetMap and is available under the ${ext(
      ODBL_URL,
      'Open Database License (ODbL) 1.0',
    )}. The rules that made it are in the same repository.</p>
  </section>`
}

function caveats(file: StationNearbyFile): string {
  return `<ul class="plain skp-notes">
      <li><b>Distances are straight lines</b> between the station and the place on the map (the middle of a building or park), rounded to 10 m. The walk is usually longer.</li>
      <li>Places whose map point is within ${file.radiusM} m of the station. At most the ${file.capPerKind} nearest of each kind are listed per station; the rest are counted.</li>
      <li>Only the kinds of place the query asked OpenStreetMap for. Pharmacies, ATMs, banks, bus stops and schools were not part of the query, so they are not shown.</li>
      <li>Stations are listed as mapped in OpenStreetMap. It does not say whether trains stop there today; stations mapped as under construction or proposed are left out. Opening status here is <span class="nv">Not publicly verified</span>.</li>
    </ul>`
}

function placeItem(p: NearbyPlace): string {
  const extra = [p.en ? `<span class="skp-en">${esc(p.en)}</span>` : '', p.r ? `<span class="tag">${esc(p.r)}</span>` : ''].filter(Boolean).join(' ')
  return `<li><a href="${osmUrl(p.osm)}" rel="noopener" target="_blank">${esc(p.n)}</a>${extra ? ` ${extra}` : ''} <span class="skp-m" title="Straight-line distance">≈${p.m} m</span></li>`
}

export function stationRow(s: NearbyStation, file: StationNearbyFile): string {
  const groups = groupByKind(s.places)
  const more = s.more ?? {}
  const body = groups.length
    ? groups
        .map(([k, list]) => {
          const extra = more[k] ? `<li class="muted">and ${more[k]} more mapped within ${file.radiusM} m</li>` : ''
          return `<div class="skp-g skp-${k}"><h4>${esc(KIND_LABEL[k])}</h4><ul>${list.map(placeItem).join('')}${extra}</ul></div>`
        })
        .join('')
    : `<p class="muted">No places of these kinds are mapped within ${file.radiusM} m in OpenStreetMap yet.</p>`
  return `<tr id="st-${esc(s.osm)}" data-q="${esc(searchText(s))}"><th scope="row"><b>${esc(s.name)}</b>${s.en ? `<br /><span class="skp-en">${esc(s.en)}</span>` : ''}${
    s.network ? `<br /><small class="muted">${esc(s.network)}</small>` : ''
  }<br /><small><a href="${osmUrl(s.osm)}" rel="noopener" target="_blank">On the map</a></small></th><td><div class="skp-grid">${body}</div></td></tr>`
}

function meta(path: string, title: string, description: string) {
  return { path, title: `${title} | Bharat Build`, description, image: `${SITE_URL}/og/home.png`, imageAlt: 'Bharat Build' }
}

const KIND_LEGEND = KIND_ORDER.map((k) => KIND_LABEL[k].toLowerCase()).join(', ')

function systemsFor(city: string): string[] {
  return METRO_SYSTEMS.filter((m) => m.city === city).map((m) => m.system)
}

function stateFor(city: string): string {
  return METRO_SYSTEMS.find((m) => m.city === city)?.state ?? ''
}

export function stationKePaasIndexPage(file: StationNearbyFile): string {
  const byState = new Map<string, NearbyCity[]>()
  for (const c of file.cities) {
    const st = stateFor(c.id) || 'Other'
    byState.set(st, [...(byState.get(st) ?? []), c])
  }
  const totalStations = file.cities.reduce((n, c) => n + c.stations.length, 0)
  const totalPlaces = new Set(file.cities.flatMap((c) => c.stations.flatMap((s) => s.places.map((p) => p.osm)))).size
  const groups = [...byState.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(
      ([state, cities]) => `<h3 class="skp-state">${esc(state)}</h3><ul class="cards">${cities
        .map((c) => {
          const withPlaces = c.stations.filter((s) => s.places.length).length
          return `<li class="card"><h3><a href="${stationKePaasCityPath(c.id)}">${esc(c.name)}</a></h3>
            <p class="muted">${esc(systemsFor(c.id).join(' · '))}</p>
            <p><b>${c.stations.length}</b> station${c.stations.length === 1 ? '' : 's'} mapped · ${withPlaces} with places listed nearby</p>
            <p><a href="${transitCityLink(c.id)}">Stations today →</a></p></li>`
        })
        .join('')}</ul>`,
    )
    .join('')
  const left = file.excluded.map((e) => `<tr><td>${esc(e.reason)}</td><td>${e.count}</td></tr>`).join('')
  const body = `${sideTabs('transit')}<p class="crumbs"><a href="/transit">Transit</a> › Station ke paas</p>
    <section class="intro skp-hero">
      <p class="stamp"><span lang="hi">Aaj aur kal, ek jagah</span> · Station ke paas</p>
      <h1>Station ke paas: what’s near every metro station</h1>
      <p>Get off the metro and need a hospital, a police station, a bus stand, a college or a temple? Pick your city to see, for each station, the places mapped within a short walk, nearest first, with a straight-line distance.</p>
      <div class="kpis">
        <div><b>${file.cities.length}</b><span>cities</span></div>
        <div><b>${totalStations}</b><span>stations</span></div>
        <div><b>${totalPlaces.toLocaleString('en-IN')}</b><span>places listed</span></div>
        <div><b>${file.radiusM} m</b><span>around each station</span></div>
      </div>
      <p class="muted">From OpenStreetMap, read on ${esc(osmDate(file))}. Kinds of place: ${esc(KIND_LEGEND)}.</p>
    </section>
    <section><h2>Pick a city</h2>${groups}</section>
    <section><h2>How to read it</h2>${caveats(file)}</section>
    <section><h2>Stations left out</h2>
      <p class="muted">Station points in the raw OpenStreetMap file that are not listed, and why. Only metro systems listed on the <a href="/transit">Transit side</a> are covered.</p>
      <div class="table-wrap"><table><thead><tr><th>Reason</th><th>Points</th></tr></thead><tbody>${left}</tbody></table></div>
    </section>
    ${credit(file)}`
  return layout({
    meta: meta(
      stationKePaasPath,
      'Station ke paas: hospitals, police, parks and more near every metro station',
      `Places near ${totalStations} metro stations in ${file.cities.length} Indian cities, from OpenStreetMap: hospitals, police, bus stations, colleges, temples, parks and malls, with straight-line distances.`,
    ),
    active: '/transit',
    body,
  })
}

export function stationKePaasCityPage(city: NearbyCity, file: StationNearbyFile): string {
  const kinds = kindsIn(city)
  const tableId = 'skp-table'
  const rows = city.stations.map((s) => stationRow(s, file)).join('')
  const body = `${sideTabs('transit')}<p class="crumbs"><a href="/transit">Transit</a> › <a href="${stationKePaasPath}">Station ke paas</a> › ${esc(city.name)}</p>
    <section class="intro skp-hero">
      <p class="stamp"><span lang="hi">Aaj aur kal, ek jagah</span> · Station ke paas</p>
      <h1>${esc(city.name)}: what’s near each metro station</h1>
      <p>${city.stations.length} station${city.stations.length === 1 ? '' : 's'}, each with the useful places mapped within ${file.radiusM} m, nearest first. ${
        kinds.length ? `Here that means ${esc(kinds.map((k) => KIND_LABEL[k].toLowerCase()).join(', '))}.` : ''
      }</p>
      <p class="fl"><a class="chip chip-link" href="${transitCityLink(city.id)}"><small>Aaj · lines and timings</small><b>Stations today in ${esc(city.name)} →</b></a></p>
      <p class="muted">From OpenStreetMap, read on ${esc(osmDate(file))}. Distances are straight lines, not walking routes.</p>
    </section>
    <form class="filters" role="search" data-nosubmit><label>Find a station or a place <input type="search" data-filter="${tableId}" placeholder="Station or place name" autocomplete="off" /></label><p class="hint" data-filter-count="${tableId}"></p></form>
    <div class="table-wrap"><table id="${tableId}" class="skp-table"><thead><tr><th scope="col">Station</th><th scope="col">Nearby (straight-line distance)</th></tr></thead><tbody>${rows}</tbody></table></div>
    <section><h2>How to read it</h2>${caveats(file)}</section>
    ${credit(file)}`
  return layout({
    meta: meta(
      stationKePaasCityPath(city.id),
      `${city.name} metro: what’s near each station`,
      `Hospitals, police, bus stations, colleges, temples, parks and malls near ${city.stations.length} ${city.name} metro stations, from OpenStreetMap, with straight-line distances.`,
    ),
    active: '/transit',
    body,
  })
}

export interface StationKePaasPage {
  path: string
  html: string
}

export function stationKePaasPages(file: StationNearbyFile): StationKePaasPage[] {
  return [
    { path: stationKePaasPath, html: stationKePaasIndexPage(file) },
    ...file.cities.map((c) => ({ path: stationKePaasCityPath(c.id), html: stationKePaasCityPage(c, file) })),
  ]
}

export const STATION_KE_PAAS_CSS = `
.skp-hero{border-left:4px solid #2bb673;padding-left:14px}
.skp-state{margin:18px 0 6px;font-size:15px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.skp-table{width:100%}
.skp-table th[scope=row]{width:22%;min-width:140px;text-align:left;vertical-align:top;padding:10px 8px}
.skp-table td{vertical-align:top;padding:8px}
.skp-table tbody tr{border-top:1px solid var(--line)}
.skp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px 16px}
.skp-g h4{margin:0 0 2px;font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.skp-g ul{margin:0;padding:0;list-style:none}
.skp-g li{margin:2px 0;line-height:1.35}
.skp-m{color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap;font-size:12px}
.skp-en{color:var(--muted);font-size:12px}
.skp-notes li{margin:4px 0}
@media (max-width:640px){.skp-table thead{display:none}.skp-table tr,.skp-table th[scope=row],.skp-table td{display:block;width:auto}}
`
