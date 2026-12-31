/**
 * Shehar vs shehar: two cities side by side, today and tomorrow, from data already on the site.
 *
 * Rules:
 * - Every value comes from data Bharat Build already shows with its source (metro systems read on
 *   operators' sites, the Lok Sabha metro answer, the verified projects tracker). Nothing is
 *   estimated, scored or ranked, and no city is called the winner.
 * - Where a figure is not published for a city, the cell says so instead of showing zero.
 * - Plain HTML: the comparison reads without JavaScript. A tiny inline script only turns the
 *   two drop-downs into a link to the right pair page.
 */
import { CITIES } from '../data/cities'
import { METRO_BUILDING, METRO_BUILDING_ONLY_CITIES, METRO_BUILDING_SOURCE, type MetroBuildingRow } from '../data/metroBuilding'
import { METRO_LENGTH, METRO_LENGTH_SOURCE } from '../data/metroLength'
import { METRO_CHECKED, METRO_COUNT_SOURCE, type MetroSystem } from '../data/metroSystems'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, type Project } from '../data/types'
import { projectsNearCity } from './filters'
import { formatCrore, formatDate } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout, sideTabs, statusBadge } from './staticPages'
import { futureForCity, projectsNearPoints, transitCities, transitCityPath, type LoadedFeed, type TransitCity } from './transitPages'

export const comparePath = '/compare'

export interface CompareCity {
  id: string
  name: string
  state: string
  metros: MetroSystem[]
  /** True when Bharat Build shows an official open timetable for this city. */
  openTimetable: boolean
  /** Tracked projects for this city that are not fully open yet. */
  coming: Project[]
  /** Tracked projects for this city that are open. */
  opened: Project[]
  /** Metro projects being built or sanctioned, from the Lok Sabha answer. */
  building: MetroBuildingRow[]
  hasTransitPage: boolean
}

function short(name: string): string {
  return name.replace(/ NCR$/, '').replace(/-NCR$/, '')
}

/** Every city the site knows: Transit cities (metros, open feeds) and the tracker's own cities. */
export function compareCities(feeds: LoadedFeed[]): CompareCity[] {
  const out = new Map<string, CompareCity>()
  const fromTransit = (c: TransitCity): CompareCity => {
    const future = futureForCity(c)
    return {
      id: c.id,
      name: c.name,
      state: c.state,
      metros: c.metros,
      openTimetable: c.live.length > 0,
      coming: future.filter((p) => p.status !== 'Operational'),
      opened: future.filter((p) => p.status === 'Operational'),
      building: METRO_BUILDING.filter((r) => r.city === c.id),
      hasTransitPage: true,
    }
  }
  for (const c of transitCities(feeds)) {
    if (c.id === 'india') continue
    out.set(c.id, fromTransit(c))
  }
  for (const city of CITIES) {
    if (out.has(city.id)) continue
    const future = projectsNearCity(PROJECTS, city.id)
    out.set(city.id, {
      id: city.id,
      name: city.name,
      state: '',
      metros: [],
      openTimetable: false,
      coming: future.filter((p) => p.status !== 'Operational'),
      opened: future.filter((p) => p.status === 'Operational'),
      building: METRO_BUILDING.filter((r) => r.city === city.id),
      hasTransitPage: false,
    })
  }
  for (const c of METRO_BUILDING_ONLY_CITIES) {
    if (out.has(c.id)) continue
    const future = projectsNearPoints([c.near], 20).map((n) => n.project)
    out.set(c.id, {
      id: c.id,
      name: c.name,
      state: c.state,
      metros: [],
      openTimetable: false,
      coming: future.filter((p) => p.status !== 'Operational'),
      opened: future.filter((p) => p.status === 'Operational'),
      building: METRO_BUILDING.filter((r) => r.city === c.id),
      hasTransitPage: false,
    })
  }
  return [...out.values()]
    .filter((c) => c.metros.length || c.coming.length || c.opened.length || c.building.length)
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** One page per pair, ids in alphabetical order so each pair has one address. */
export function pairPath(a: string, b: string): string {
  const [x, y] = [a, b].sort()
  return `${comparePath}/${x}-vs-${y}`
}

function round(km: number): string {
  return km.toLocaleString('en-IN', { maximumFractionDigits: 1 })
}

export function buildingKm(rows: MetroBuildingRow[]): number {
  return Math.round(rows.reduce((n, r) => n + r.km, 0) * 1000) / 1000
}

/** Soonest full-completion target among projects still coming, by the tracker's opening year. */
export function nextOpening(coming: Project[]): Project | null {
  const dated = coming.filter((p) => p.openingYear !== null).sort((a, b) => (a.openingYear ?? 0) - (b.openingYear ?? 0) || a.name.localeCompare(b.name))
  return dated[0] ?? null
}

export interface CostSum {
  crore: number
  withCost: number
  total: number
}

/** Adds only costs the tracker shows from a source; says how many projects have one. */
export function sourcedCost(coming: Project[]): CostSum {
  const withCost = coming.filter((p) => p.estimatedCostCrore !== null)
  return { crore: withCost.reduce((n, p) => n + (p.estimatedCostCrore ?? 0), 0), withCost: withCost.length, total: coming.length }
}

const nv = (text = 'Not published') => `<span class="nv">${esc(text)}</span>`

/** NCR cities the Ministry counts inside its one Delhi and NCR figure. */
const IN_NCR_FIGURE = new Set(['gurugram', 'noida', 'meerut'])

export function runningKmCell(c: CompareCity): string {
  const rows = METRO_LENGTH.filter((r) => r.transitCity === c.id)
  if (rows.length) {
    return rows
      .map((r) => `<b class="big">${r.km.toLocaleString('en-IN', { maximumFractionDigits: 3 })} km</b> ${esc(r.kind === 'rapid-rail' ? r.name : r.states.length > 1 ? `${r.name}, one shared figure` : r.name)}`)
      .join('')
  }
  if (IN_NCR_FIGURE.has(c.id)) return 'Counted in the Ministry’s one Delhi and NCR figure'
  return c.metros.length ? nv('Not listed separately') : nv('None running')
}

interface Row {
  label: string
  hint?: string
  cell: (c: CompareCity) => string
}

const TODAY_ROWS: Row[] = [
  {
    label: 'Metro running today (km)',
    hint: `Operational length as printed in ${METRO_LENGTH_SOURCE.title}, ${formatDate(METRO_LENGTH_SOURCE.published)}.`,
    cell: (c) => runningKmCell(c),
  },
  {
    label: 'Metro and rapid rail running',
    hint: `Systems read on each operator’s own website, checked ${formatDate(METRO_CHECKED)}.`,
    cell: (c) =>
      c.metros.length
        ? `<b class="big">${c.metros.length}</b> ${c.metros.map((m) => esc(m.system)).join(', ')}`
        : nv('None running'),
  },
  {
    label: 'Lines listed on Bharat Build',
    hint: 'Only lines whose name and end stations were read on the operator’s site.',
    cell: (c) => {
      const lines = c.metros.flatMap((m) => m.lines)
      if (!c.metros.length) return nv('No metro')
      return lines.length ? `<b class="big">${lines.length}</b> ${lines.map((l) => esc(l.name)).join(', ')}` : nv('Not confirmed yet')
    },
  },
  {
    label: 'Official timetable on Bharat Build',
    hint: 'Shown only where the operator publishes an open timetable file.',
    cell: (c) => (c.openTimetable ? '<b>Yes</b>, from the operator’s open file' : c.metros.length ? 'Not yet: the operator’s terms or download do not allow it' : nv('No metro')),
  },
]

const FUTURE_ROWS: Row[] = [
  {
    label: 'Metro being built or sanctioned',
    hint: `Projects listed in ${METRO_BUILDING_SOURCE.label}. Progress as reported there.`,
    cell: (c) =>
      c.building.length
        ? `<b class="big">${round(buildingKm(c.building))} km</b> in ${c.building.length} project${c.building.length > 1 ? 's' : ''}<ul class="plain small">${c.building
            .map((r) => `<li>${esc(r.project)}: ${round(r.km)} km, ${esc(r.progress)}</li>`)
            .join('')}</ul>`
        : nv('Not in the Ministry’s list'),
  },
  {
    label: 'Tracked projects coming',
    hint: 'Projects in Bharat Build’s verified tracker that serve the city and are not fully open.',
    cell: (c) => {
      if (!c.coming.length) return nv('None tracked')
      const by = (s: Project['status']) => c.coming.filter((p) => p.status === s).length
      const parts = (['Partially Open', 'Under Construction', 'Planned'] as const).filter((s) => by(s)).map((s) => `${by(s)} ${s.toLowerCase()}`)
      return `<b class="big">${c.coming.length}</b> ${esc(parts.join(', '))}`
    },
  },
  {
    label: 'Soonest completion target',
    hint: 'Among those projects, by the year the tracker gives for full completion. Targets are not guarantees.',
    cell: (c) => {
      const p = nextOpening(c.coming)
      return p ? `<a href="${directoryPath(p)}">${esc(p.shortName || p.name)}</a>: ${esc(p.expectedOpening)}` : nv('No dated target')
    },
  },
  {
    label: 'Cost of projects coming',
    hint: 'Adds only costs with a linked source. Shared corridors count fully for each city they serve.',
    cell: (c) => {
      const s = sourcedCost(c.coming)
      if (!s.total) return nv('None tracked')
      if (!s.withCost) return nv('No sourced cost yet')
      return `<b class="big">${esc(formatCrore(s.crore))}</b> for ${s.withCost} of ${s.total} project${s.total > 1 ? 's' : ''}`
    },
  },
  {
    label: 'Recently opened, tracked here',
    cell: (c) => (c.opened.length ? `<b class="big">${c.opened.length}</b> ${c.opened.map((p) => `<a href="${directoryPath(p)}">${esc(p.shortName || p.name)}</a>`).join(', ')}` : nv('None tracked')),
  },
]

function table(title: string, stamp: string, rows: Row[], a: CompareCity, b: CompareCity): string {
  return `<section class="vs-block"><p class="stamp">${esc(stamp)}</p><h2>${esc(title)}</h2><div class="table-wrap"><table class="vs-table"><thead><tr><th scope="col">What</th><th scope="col">${esc(
    short(a.name),
  )}</th><th scope="col">${esc(short(b.name))}</th></tr></thead><tbody>${rows
    .map(
      (r) =>
        `<tr><th scope="row">${esc(r.label)}${r.hint ? `<small>${esc(r.hint)}</small>` : ''}</th><td>${r.cell(a)}</td><td>${r.cell(b)}</td></tr>`,
    )
    .join('')}</tbody></table></div></section>`
}

const VS_STYLE = `<style>
.vs-pick{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-end;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;margin:16px 0}
.vs-pick label{display:flex;flex-direction:column;font-size:13px;color:var(--muted);gap:4px}
.vs-block{margin-top:28px}.vs-title{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.vs-title .vs{font-size:14px;border:1px dashed var(--warn);color:var(--warn);border-radius:999px;padding:2px 10px}
.vs-table th[scope=row]{width:30%}.vs-table th[scope=row] small{display:block;color:var(--muted);font-weight:400;font-size:12px;margin-top:2px}
.vs-table td{width:35%}.vs-table .big{font-size:20px;display:block}.vs-table .small{font-size:13px;margin:4px 0 0}
.vs-cities{columns:3 200px;padding-left:18px}
</style>`

function picker(cities: CompareCity[], a?: string, b?: string): string {
  const opts = (sel?: string) => cities.map((c) => `<option value="${c.id}"${c.id === sel ? ' selected' : ''}>${esc(short(c.name))}</option>`).join('')
  return `<form class="vs-pick" id="vs-pick" action="${comparePath}" aria-label="Choose two cities">
    <label>First city <select name="a" required>${opts(a ?? 'mumbai')}</select></label>
    <label>Second city <select name="b" required>${opts(b ?? 'delhi')}</select></label>
    <button class="btn" type="submit">Compare</button>
    <p class="hint">Same city twice? Pick another one. Every pair has its own page you can share.</p>
  </form>
  <script>(function(){var f=document.getElementById('vs-pick');if(!f)return;f.addEventListener('submit',function(e){e.preventDefault();var a=f.a.value,b=f.b.value;if(a===b){f.b.focus();return}var p=[a,b].sort();location.href='${comparePath}/'+p[0]+'-vs-'+p[1]})})()</script>`
}

function sourcesNote(): string {
  return `<section class="credits"><h2>Where these numbers come from</h2><ul class="plain">
    <li>Metro systems running: operators’ own websites, checked ${esc(formatDate(METRO_CHECKED))}. National total: ${esc(METRO_COUNT_SOURCE.text)} (<a href="${esc(
      METRO_COUNT_SOURCE.url,
    )}" rel="noopener" target="_blank">${esc(METRO_COUNT_SOURCE.label)}</a>).</li>
    <li>Metro being built: <a href="${esc(METRO_BUILDING_SOURCE.url)}" rel="noopener" target="_blank">${esc(METRO_BUILDING_SOURCE.label)}</a>. ${esc(METRO_BUILDING_SOURCE.note)}</li>
    <li>Projects coming, targets and costs: Bharat Build’s <a href="/projects">verified projects tracker</a>, where each figure links to its source.</li>
    <li>Metro running (km): <a href="${esc(METRO_LENGTH_SOURCE.url)}" rel="noopener" target="_blank">${esc(METRO_LENGTH_SOURCE.publisher)}, ${esc(METRO_LENGTH_SOURCE.title)}</a>, ${esc(
      formatDate(METRO_LENGTH_SOURCE.published),
    )}. Delhi and its NCR cities share one figure there, so Gurugram, Noida and Meerut are not given their own.</li>
  </ul></section>`
}

export function compareIndexPage(cities: CompareCity[]): string {
  const popular: [string, string][] = [
    ['mumbai', 'delhi'],
    ['bengaluru', 'chennai'],
    ['bengaluru', 'hyderabad'],
    ['pune', 'mumbai'],
    ['kolkata', 'chennai'],
    ['ahmedabad', 'surat'],
    ['lucknow', 'kanpur'],
    ['jaipur', 'indore'],
  ].filter(([a, b]) => cities.some((c) => c.id === a) && cities.some((c) => c.id === b)) as [string, string][]
  const name = (id: string) => short(cities.find((c) => c.id === id)?.name ?? id)
  const body = `${VS_STYLE}
    ${sideTabs('projects')}
    <section class="intro transit-hero"><p class="stamp">Shehar vs shehar</p><h1>Compare two cities, aaj aur kal</h1>
      <p>Pick two cities and see side by side what already runs there today and what is being built: metro systems, lines, tracked projects, the soonest completion target and the costs that have a source. No scores and no winner, just the facts with their sources.</p></section>
    ${picker(cities)}
    <h2>Popular pairs</h2>
    <ul class="vs-cities">${popular.map(([a, b]) => `<li><a href="${pairPath(a, b)}">${esc(name(a))} vs ${esc(name(b))}</a></li>`).join('')}</ul>
    <h2>All ${cities.length} cities</h2>
    <ul class="vs-cities">${cities.map((c) => `<li>${esc(short(c.name))}${c.state ? ` <span class="muted">· ${esc(c.state)}</span>` : ''}</li>`).join('')}</ul>
    ${sourcesNote()}`
  return layout({
    meta: {
      path: comparePath,
      title: 'Shehar vs shehar: compare two Indian cities’ metro and infrastructure | Bharat Build',
      description: 'Compare two Indian cities side by side: metro running today, metro being built, tracked projects, completion targets and sourced costs.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Shehar vs shehar on Bharat Build',
    },
    active: '/compare',
    body,
  })
}

export function comparePairPage(a: CompareCity, b: CompareCity, cities: CompareCity[]): string {
  const link = (c: CompareCity) => (c.hasTransitPage ? `<a href="${transitCityPath(c.id)}">${esc(short(c.name))} today</a>` : '')
  const cats = (c: CompareCity) => {
    const by = new Map<string, number>()
    for (const p of c.coming) by.set(p.category, (by.get(p.category) ?? 0) + 1)
    return [...by.entries()].map(([k, n]) => `${CATEGORY_META[k as Project['category']].label} ${n}`).join(' · ')
  }
  const list = (c: CompareCity) =>
    c.coming.length
      ? `<div><h3>${esc(short(c.name))}</h3><p class="muted">${esc(cats(c))}</p><ul class="plain">${c.coming
          .map((p) => `<li><a href="${directoryPath(p)}">${esc(p.name)}</a> ${statusBadge(p.status)} <span class="muted">${esc(p.expectedOpening)}</span></li>`)
          .join('')}</ul></div>`
      : `<div><h3>${esc(short(c.name))}</h3><p class="muted">No coming projects tracked yet.</p></div>`
  const title = `${short(a.name)} vs ${short(b.name)}`
  const body = `${VS_STYLE}
    ${sideTabs('projects')}
    <p class="crumbs"><a href="${comparePath}">Shehar vs shehar</a> › ${esc(title)}</p>
    <section class="intro transit-hero"><p class="stamp">Shehar vs shehar</p><h1 class="vs-title">${esc(short(a.name))} <span class="vs">vs</span> ${esc(short(b.name))}</h1>
      <p>Side by side: what runs today and what is being built. No scores and no winner; each cell says where its figure comes from, and blank means not published.</p>
      <p class="fl">${[link(a), link(b)].filter(Boolean).join(' · ')}</p></section>
    ${table('Running today', 'Aaj · running today', TODAY_ROWS, a, b)}
    ${table('Being built', 'Kal · being built', FUTURE_ROWS, a, b)}
    <section class="future-wrap"><h2>Projects coming, city by city</h2><div class="cards">${list(a)}${list(b)}</div></section>
    <h2>Compare another pair</h2>
    ${picker(cities, a.id, b.id)}
    ${sourcesNote()}`
  return layout({
    meta: {
      path: pairPath(a.id, b.id),
      title: `${title}: metro and infrastructure, aaj aur kal | Bharat Build`,
      description: `${title} side by side: metro running today, metro being built, tracked projects, completion targets and sourced costs, with sources.`,
      image: `${SITE_URL}/og/home.png`,
      imageAlt: `${title} on Bharat Build`,
    },
    active: '/compare',
    body,
  })
}

export interface ComparePage {
  path: string
  html: string
}

export function comparePages(feeds: LoadedFeed[]): ComparePage[] {
  const cities = compareCities(feeds)
  const pages: ComparePage[] = [{ path: comparePath, html: compareIndexPage(cities) }]
  for (let i = 0; i < cities.length; i++) {
    for (let j = i + 1; j < cities.length; j++) {
      const [a, b] = [cities[i], cities[j]].sort((x, y) => x.id.localeCompare(y.id))
      pages.push({ path: pairPath(a.id, b.id), html: comparePairPage(a, b, cities) })
    }
  }
  return pages
}
