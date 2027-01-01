/**
 * /highways: national highways and toll plazas running today (Aaj) beside the expressways the
 * tracker follows (Kal). Plain HTML. Every figure links to its source and says when it is as on.
 */
import {
  HW_NOT_PUBLISHED,
  HW_SOURCES,
  NH_FEE_PLAZAS,
  NH_LENGTH_BY_STATE,
  NH_LENGTH_PIB,
  NH_LENGTH_TOTAL,
  OSM_TOLL_BOOTHS,
  type Figure,
} from '../data/highways'
import { PROJECTS } from '../data/projects'
import { STATUS_ORDER, type Project } from '../data/types'
import { NOT_VERIFIED, formatCrore, formatDate, recordFor, sourceById } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout, statePath, statusBadge } from './staticPages'

export const highwaysPath = '/highways'

const num = (n: number) => n.toLocaleString('en-IN')

function src(id: string, label?: string): string {
  const s = HW_SOURCES[id]
  if (!s) throw new Error(`Unknown highway source ${id}`)
  return `<a class="src" href="${esc(s.url)}" rel="noopener" target="_blank">${esc(label ?? `${s.publisher}, ${formatDate(s.date)}`)}</a>`
}

function asOn(f: Figure): string {
  return `as on ${esc(formatDate(f.asOf))} · ${src(f.source)}`
}

/** Adds the state rows and compares them with the total printed in the same file. */
export function reconcileStates(rows = NH_LENGTH_BY_STATE, total = NH_LENGTH_TOTAL.value) {
  const sum = rows.reduce((n, [, km]) => n + km, 0)
  return { sum, total, difference: total - sum, matches: sum === total }
}

/** Expressways in the projects tracker, still to open first. */
export function expresswayProjects(projects: Project[] = PROJECTS): Project[] {
  return projects
    .filter((p) => p.category === 'expressway')
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.name.localeCompare(b.name))
}

/** A cost only when the project's record links it to a source. */
function costCell(project: Project): string {
  const record = recordFor(project)
  if (project.estimatedCostCrore === null) return `<span class="nv">${NOT_VERIFIED}</span>`
  const figure = record.costs.find((c) => c.crore === project.estimatedCostCrore)
  const source = sourceById(record, figure?.source)
  if (!source) return `<span class="nv">${NOT_VERIFIED}</span>`
  const partial = figure?.partialScope ? ' <small class="muted">(part of the project)</small>' : ''
  return `${esc(formatCrore(project.estimatedCostCrore))}${partial} <small><a class="src" href="${esc(source.url)}" rel="noopener" target="_blank">source</a></small>`
}

function projectRow(p: Project): string {
  return `<tr><td><a href="${directoryPath(p)}">${esc(p.name)}</a><br /><small class="muted">${esc(p.states.join(', '))}</small></td><td>${statusBadge(p.status)}</td><td>${esc(p.expectedOpening)}</td><td>${
    p.lengthKm !== undefined ? `${num(p.lengthKm)} km` : `<span class="nv">${NOT_VERIFIED}</span>`
  }</td><td>${costCell(p)}</td></tr>`
}

export function highwaysPage(): string {
  const r = reconcileStates()
  const rows = [...NH_LENGTH_BY_STATE].sort((a, b) => b[1] - a[1])
  const stateLinks = new Set(PROJECTS.flatMap((p) => p.states))
  const stateRows = rows
    .map(([state, km], i) => {
      const name = stateLinks.has(state) ? `<a href="${statePath(state)}">${esc(state)}</a>` : esc(state)
      const pct = (km / r.total) * 100
      const share = pct < 0.05 ? '<0.1' : pct.toLocaleString('en-IN', { maximumFractionDigits: 1 })
      return `<tr data-q="${esc(state.toLowerCase())}"><td>${i + 1}</td><td>${name}</td><td class="hw-num">${num(km)}</td><td class="hw-num">${esc(share)}%</td></tr>`
    })
    .join('')
  const reconcileText = r.matches
    ? 'The state rows add up exactly to NHAI’s total.'
    : `<b>Check:</b> the state rows add up to ${num(r.sum)} km, while the total printed in the same NHAI file is ${num(r.total)} km, a difference of ${num(Math.abs(r.difference))} km. We show both as published rather than change either.`
  const xw = expresswayProjects()
  const coming = xw.filter((p) => p.status !== 'Operational')
  const body = `<section class="intro hw-hero">
      <p class="stamp"><span lang="hi">Aaj aur kal, ek jagah</span> · Highways today and expressways being built</p>
      <h1>National highways and toll plazas</h1>
      <p>How long India’s National Highway network is, state by state, and how many toll plazas run on it today, beside the expressways being built. Every highway and toll figure links to the government document it comes from and says the date it is as on; none is from news reports or estimates. The one map count is labelled as open map data.</p>
      <nav class="side-tabs" aria-label="Today and tomorrow"><a href="#aaj" aria-current="page">Aaj · running today</a><a href="#kal">Kal · being built</a></nav>
      <div class="kpis">
        <div><b>${num(NH_LENGTH_TOTAL.value)} km</b><span>${esc(NH_LENGTH_TOTAL.label)}, as on ${esc(formatDate(NH_LENGTH_TOTAL.asOf))}</span></div>
        <div><b>${num(NH_FEE_PLAZAS.value)}</b><span>${esc(NH_FEE_PLAZAS.label)}, ${esc(formatDate(NH_FEE_PLAZAS.asOf))}</span></div>
        <div><b>${coming.length}</b><span>Expressways in our tracker still to open fully</span></div>
      </div>
    </section>

    <section id="aaj">
      <p class="stamp">Aaj · running today</p>
      <h2>National Highway length</h2>
      <p><b>${num(NH_LENGTH_TOTAL.value)} km</b> of National Highways, ${asOn(NH_LENGTH_TOTAL)}.</p>
      <p>The Ministry’s own headline puts the network at over ${num(NH_LENGTH_PIB.value)} km in 2025-26, up from about 91,287 km in 2014 <small>${src(NH_LENGTH_PIB.source)}</small>. The two documents are as on different dates, so the figures differ slightly.</p>
      <h3>By state and union territory</h3>
      <form class="filters" role="search" data-nosubmit><label>Find a state <input type="search" data-filter="hw-table" placeholder="State or UT, e.g. Tamil Nadu" autocomplete="off" /></label><p class="hint" data-filter-count="hw-table"></p></form>
      <div class="table-wrap"><table id="hw-table"><thead><tr><th>#</th><th>State / UT</th><th>NH length (km)</th><th>Share of total</th></tr></thead><tbody>${stateRows}</tbody></table></div>
      <p class="muted">Rows as printed by NHAI, ${asOn(NH_LENGTH_TOTAL)}. Sorted longest first. ${reconcileText}</p>
    </section>

    <section>
      <h2>Toll plazas on National Highways</h2>
      <p><b>${num(NH_FEE_PLAZAS.value)}</b> fee plazas (toll plazas) were running on National Highways, as of ${esc(formatDate(NH_FEE_PLAZAS.asOf))}, according to the Road Transport minister’s written answer in the Lok Sabha <small>${src(NH_FEE_PLAZAS.source)}</small>. ${esc(NH_FEE_PLAZAS.note ?? '')}</p>
      <h3>Toll booths on the open map</h3>
      <p><b>${num(OSM_TOLL_BOOTHS.value)}</b> ${esc(OSM_TOLL_BOOTHS.label.replace(/^Toll/, 'toll'))}, as on ${esc(formatDate(OSM_TOLL_BOOTHS.asOf))} <small>${src(OSM_TOLL_BOOTHS.source, '© OpenStreetMap contributors')}</small>.</p>
      <p class="muted">${esc(OSM_TOLL_BOOTHS.note ?? '')}</p>
    </section>

    <section id="kal" class="future-wrap">
      <p class="stamp">Kal · being built</p>
      <h2>Expressways in the tracker</h2>
      <p>${xw.length} expressways from Bharat Build’s <a href="/projects">projects tracker</a>, ${coming.length} still to open fully. Opening targets are official targets or, where marked, reported ones; they are not guarantees. A cost is shown only where the project page links it to a source.</p>
      <div class="table-wrap"><table id="hw-kal"><thead><tr><th>Expressway</th><th>Status</th><th>Expected opening</th><th>Length</th><th>Cost</th></tr></thead><tbody>${xw.map(projectRow).join('')}</tbody></table></div>
    </section>

    <section class="credits"><h2>Sources and credits</h2>
      <ul class="plain">${Object.values(HW_SOURCES)
        .map((s) => `<li>${esc(s.publisher)}: <a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.title)}</a>, ${esc(formatDate(s.date))}${s.official ? '' : ' (open data, not an official list)'}</li>`)
        .join('')}</ul>
      <p class="muted">Toll booth count: data © OpenStreetMap contributors, available under the Open Database License (ODbL).</p>
      <h3>Not published officially</h3>
      <ul class="plain">${HW_NOT_PUBLISHED.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </section>`
  return layout({
    meta: {
      path: highwaysPath,
      title: 'National highways and toll plazas, state by state, with expressways being built | Bharat Build',
      description: `${num(NH_LENGTH_TOTAL.value)} km of National Highways and ${num(NH_FEE_PLAZAS.value)} toll plazas, from NHAI and Lok Sabha figures, beside the expressways being built.`,
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build',
    },
    active: highwaysPath,
    body,
  })
}

export const HIGHWAYS_CSS = `
.hw-hero{border-left:4px solid #f0b429;padding-left:14px}
.hw-num{font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
#hw-table td,#hw-table th,#hw-kal td,#hw-kal th{padding:6px 8px;text-align:left;vertical-align:top}
#hw-table td.hw-num{text-align:right}
`
