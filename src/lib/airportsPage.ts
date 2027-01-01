/**
 * /airports: India's airports today (AAI's monthly traffic figures and its airport list) beside the
 * new airports Bharat Build tracks (kal). Plain HTML; the table filter is the shared one in static.js.
 */
import {
  AAI_LIST,
  AAI_LIST_UPDATED,
  AAI_MOVEMENTS,
  AAI_PASSENGERS,
  AAI_STATES,
  AAI_SUMMARY,
  AIRPORTS,
  AIRPORTS_READ_ON,
  AIRPORT_MONTH,
  AIRPORT_SOURCES,
  KAL_AIRPORTS,
  airportState,
  listedAirport,
  stateName,
} from '../data/airports'
import { PROJECTS } from '../data/projects'
import { GROUP_LABEL, sameAirport, type AirportMonth } from './aaiTraffic'
import { formatDate } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout, statePath, statusBadge } from './staticPages'

export const airportsPath = '/airports'

const NV = '<span class="nv">Not publicly verified</span>'

function src(id: string, label = 'source'): string {
  const s = AIRPORT_SOURCES[id]
  if (!s) throw new Error(`Unknown airport source ${id}`)
  return `<a class="src" href="${esc(s.url)}" rel="noopener" target="_blank" title="${esc(s.title)}">${esc(label)}</a>`
}

/** Whole numbers in the Indian style, e.g. 3,51,29,863. */
export function inr(n: number): string {
  return n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

/** Change from the same month a year earlier, one decimal like AAI prints it; null when there is nothing to compare. */
export function yoy(now: number | null, prev: number | null): number | null {
  if (now === null || prev === null || prev === 0) return null
  return Math.round(((now - prev) / prev) * 1000) / 10
}

const ACRONYMS = new Set(['DIAL', 'BIAL', 'GHIAL', 'KIAL', 'MIAL', 'NMIAL', 'NIAL', 'GVIAL', 'HAL', 'NSCBI', 'CE'])

/** AAI prints names in capitals; this keeps operator short forms such as DIAL as they are. */
export function displayName(aai: string): string {
  return aai
    .split(/(\s+|\(|\))/)
    .map((w) => (ACRONYMS.has(w) || !/[A-Z]/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .join('')
}

/** Headline figures, all read from AAI's files. */
export function headline() {
  const pax = AAI_PASSENGERS.find((p) => p.part === 'total')!
  const mov = AAI_MOVEMENTS.find((p) => p.part === 'total')!
  const operational = AAI_LIST.filter((a) => a.operational)
  return {
    listed: AAI_LIST.length,
    operational: operational.length,
    operationalEnclaves: operational.filter((a) => a.kind === 'civil enclave').length,
    passengers: pax.grandTotal.month,
    passengersPrev: pax.grandTotal.monthPrev,
    passengersYtd: pax.grandTotal.ytd,
    movements: mov.grandTotal.month,
    movementsPrev: mov.grandTotal.monthPrev,
    freightThousandTonnes: AAI_SUMMARY.freightThousandTonnes,
    inTable: AIRPORTS.length,
    withPassengers: AIRPORTS.filter((a) => (a.passengers.total ?? 0) > 0).length,
  }
}

/** Airports AAI lists as operational that do not appear in the month's traffic tables. */
export function listedButNotInTraffic(): string[] {
  const inTraffic = new Set(AIRPORTS.map((a) => listedAirport(a.name)?.name).filter(Boolean))
  return AAI_LIST.filter((a) => a.operational && !inTraffic.has(a.name) && !AIRPORTS.some((t) => sameAirport(t.name, a.name.toUpperCase())))
    .map((a) => `${displayName(a.name)} (${a.state})`)
}

const STATES_WITH_PAGES = new Set(PROJECTS.flatMap((p) => p.states))

function stateCell(state: string): string {
  return STATES_WITH_PAGES.has(state) ? `<a href="${statePath(state)}">${esc(state)}</a>` : esc(state)
}

function figure(n: number | null): string {
  return n === null ? NV : inr(n)
}

const NOT_COMPARABLE = new Set(KAL_AIRPORTS.filter((k) => k.notComparable && k.aaiName).map((k) => k.aaiName))

function changeCell(a: AirportMonth): string {
  if (NOT_COMPARABLE.has(a.name)) return '<span class="muted">not like for like</span>'
  const c = yoy(a.passengers.total, a.passengers.totalPrev)
  if (c === null) return a.passengers.totalPrev === 0 && (a.passengers.total ?? 0) > 0 ? '<span class="muted">no flights a year ago</span>' : '<span class="muted">—</span>'
  const cls = c > 0 ? 'ap-up' : c < 0 ? 'ap-down' : ''
  return `<span class="${cls}">${c > 0 ? '+' : ''}${c.toFixed(1)}%</span>`
}

function airportRow(a: AirportMonth): string {
  const state = airportState(a.name) ?? ''
  const listed = listedAirport(a.name)
  const runBy = listed ? `${esc(GROUP_LABEL[a.group])}<br /><small class="muted">AAI list: ${esc(listed.operator)}${listed.kind === 'civil enclave' ? ', civil enclave' : ''}</small>` : esc(GROUP_LABEL[a.group])
  const q = `${a.name} ${displayName(a.name)} ${state} ${GROUP_LABEL[a.group]}`.toLowerCase()
  return `<tr data-q="${esc(q)}"><td><b>${esc(displayName(a.name))}</b></td><td>${state ? stateCell(state) : NV}</td><td class="ap-who">${runBy}</td><td class="num">${figure(a.passengers.total)}</td><td class="num">${changeCell(a)}</td><td class="num">${figure(a.movements.total)}</td></tr>`
}

function byStateThenPassengers(a: AirportMonth, b: AirportMonth): number {
  const sa = airportState(a.name) ?? '~'
  const sb = airportState(b.name) ?? '~'
  return sa.localeCompare(sb) || (b.passengers.total ?? -1) - (a.passengers.total ?? -1) || a.name.localeCompare(b.name)
}

export function airportsPage(): string {
  const h = headline()
  const paxChange = yoy(h.passengers, h.passengersPrev)
  const movChange = yoy(h.movements, h.movementsPrev)
  const rows = [...AIRPORTS].sort(byStateThenPassengers)
  const busiest = [...AIRPORTS].sort((a, b) => (b.passengers.total ?? 0) - (a.passengers.total ?? 0)).slice(0, 5)
  const missing = listedButNotInTraffic()
  const stateRows = [...AAI_STATES.rows]
    .sort((a, b) => b.passengers.total - a.passengers.total)
    .map(
      (r) =>
        `<tr data-q="${esc(stateName(r.name).toLowerCase())}"><td>${stateCell(stateName(r.name))}</td><td class="num">${inr(r.passengers.total)}</td><td class="num">${inr(r.passengers.intl)}</td><td class="num">${inr(r.movements.total)}</td></tr>`,
    )
    .join('')

  const kal = KAL_AIRPORTS.map((k) => {
    const p = PROJECTS.find((x) => x.id === k.projectId)
    if (!p) throw new Error(`Unknown airport project ${k.projectId}`)
    const a = k.aaiName ? AIRPORTS.find((x) => x.name === k.aaiName) : undefined
    const traffic = a
      ? `<p><b>${inr(a.passengers.total ?? 0)}</b> passengers and <b>${inr(a.movements.total ?? 0)}</b> aircraft movements in ${esc(AIRPORT_MONTH.label)} <small>${src('passengers', 'AAI')}</small>. AAI’s row: “${esc(a.name)}”.</p>`
      : `<p>${NV} in AAI’s traffic tables.</p>`
    return `<li class="card future ap-kal"><h3><a href="${directoryPath(p)}">${esc(p.name)}</a></h3><p>${statusBadge(p.status)} <span class="muted">${esc(p.expectedOpening)}</span></p>${traffic}${k.note ? `<p class="muted"><small>${esc(k.note)}</small></p>` : ''}${p.capacity ? `<p class="muted">Built for: ${esc(p.capacity)}</p>` : ''}</li>`
  }).join('')
  const kalOpen = KAL_AIRPORTS.every((k) => PROJECTS.find((x) => x.id === k.projectId)?.status === 'Operational')

  const body = `<section class="intro ap-hero">
      <p class="stamp"><span lang="hi">Aaj aur kal, ek jagah</span> · Airports flying today, and the new ones</p>
      <h1>Airports aaj aur kal</h1>
      <p>How busy every Indian airport was in ${esc(AIRPORT_MONTH.label)}, from the Airports Authority of India’s own monthly tables, next to the new airports Bharat Build follows. No figure here is estimated: each one is copied from an AAI file and linked to it.</p>
      <div class="kpis">
        <div><b>${h.operational}</b><span>airports AAI lists as operational, of ${h.listed} on its list (${h.operationalEnclaves} are civil enclaves at defence airfields) <small>${src('list')}</small></span></div>
        <div><b>${inr(h.passengers)}</b><span>passengers at all Indian airports in ${esc(AIRPORT_MONTH.label)} (${AAI_SUMMARY.passengersMillion} million) <small>${src('passengers')}</small></span></div>
        <div><b>${inr(h.movements)}</b><span>aircraft movements (take-offs and landings, general aviation not counted) <small>${src('movements')}</small></span></div>
        <div><b>${AAI_SUMMARY.freightThousandTonnes.toFixed(2)}k t</b><span>freight handled, in thousand tonnes <small>${src('summary')}</small></span></div>
      </div>
      <p class="muted">${paxChange !== null ? `Passengers were ${Math.abs(paxChange).toFixed(1)}% ${paxChange < 0 ? 'fewer' : 'more'} than in ${esc(AIRPORT_MONTH.prevLabel)} (${inr(h.passengersPrev)})` : ''}${movChange !== null ? ` and aircraft movements ${Math.abs(movChange).toFixed(1)}% ${movChange < 0 ? 'fewer' : 'more'}` : ''}. ${esc(AIRPORT_MONTH.ytdLabel)}: ${inr(h.passengersYtd)} passengers. AAI list updated ${esc(formatDate(AAI_LIST_UPDATED))}; files read ${esc(formatDate(AIRPORTS_READ_ON))}.</p>
    </section>

    <section>
      <h2>Busiest in ${esc(AIRPORT_MONTH.label)}</h2>
      <ol class="ap-top">${busiest.map((a) => `<li><b>${esc(displayName(a.name))}</b> <span class="muted">${esc(airportState(a.name) ?? '')}</span> · ${inr(a.passengers.total ?? 0)} passengers</li>`).join('')}</ol>
    </section>

    <section>
      <h2>Find an airport</h2>
      <p>All ${h.inTable} airports in AAI’s ${esc(AIRPORT_MONTH.label)} passenger table (${h.withPassengers} had passengers that month), grouped by state. “Who runs it” is AAI’s own grouping; for airports on AAI’s list the operator it names is shown too.</p>
      <form class="filters" role="search" data-nosubmit><label>Search by airport, state or operator <input type="search" data-filter="ap-table" placeholder="e.g. Pune, Kerala or joint venture" autocomplete="off" /></label><p class="hint" data-filter-count="ap-table"></p></form>
      <div class="table-wrap"><table id="ap-table"><caption class="muted">Passengers: AAI Annexure III ${src('passengers', 'PDF')}. Aircraft movements: AAI Annexure II ${src('movements', 'PDF')}. Change is against ${esc(AIRPORT_MONTH.prevLabel)} in the same table.</caption><thead><tr><th>Airport</th><th>State / UT</th><th>Who runs it</th><th>Passengers, ${esc(AIRPORT_MONTH.short)} ${src('passengers', 'AAI')}</th><th>vs ${esc(AIRPORT_MONTH.prevLabel)}</th><th>Aircraft movements, ${esc(AIRPORT_MONTH.short)} ${src('movements', 'AAI')}</th></tr></thead><tbody>${rows.map(airportRow).join('')}</tbody></table></div>
      <p class="muted">Where AAI left an airport’s cells empty the table says “Not publicly verified”. An airport’s state is taken from AAI’s airport list; airports not on that list (leased, joint venture, state and private airports) are placed in the state they are in, and every state’s total matches AAI’s own state table below.</p>
      ${missing.length ? `<p class="muted">On AAI’s operational list but not in the ${esc(AIRPORT_MONTH.label)} traffic tables: ${esc(missing.join(', '))}.</p>` : ''}
    </section>

    <section>
      <h2>By state and union territory</h2>
      <p>AAI’s own state table for ${esc(AIRPORT_MONTH.label)} ${src('states', '(Annexure VI)')}, busiest first.</p>
      <div class="table-wrap"><table id="ap-states"><thead><tr><th>State / UT</th><th>Passengers</th><th>of which international</th><th>Aircraft movements</th></tr></thead><tbody>${stateRows}</tbody><tfoot><tr><th>All India</th><th class="num">${inr(AAI_STATES.total.passengers.total)}</th><th class="num">${inr(AAI_STATES.total.passengers.intl)}</th><th class="num">${inr(AAI_STATES.total.movements.total)}</th></tr></tfoot></table></div>
    </section>

    <section class="future-wrap">
      <p class="stamp">Kal · the new airports</p>
      <h2>New airports on Bharat Build</h2>
      <p>${kalOpen ? 'Every airport project Bharat Build follows has now opened, so each one already shows up in AAI’s tables.' : 'Airport projects Bharat Build follows, with AAI’s figures for those already flying.'} Open a project for its timeline and sources.</p>
      <ul class="cards">${kal}</ul>
      <p><a href="/projects">All projects</a> · <a href="/countdown">Opening countdown</a></p>
    </section>

    <section class="credits"><h2>Sources</h2>
      <ul class="plain">${Object.values(AIRPORT_SOURCES)
        .map((s) => `<li>Airports Authority of India: <a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.title)}</a></li>`)
        .join('')}</ul>
      <p class="muted">Source: Airports Authority of India (AAI), Government of India. Figures are reproduced as AAI published them, read on ${esc(formatDate(AIRPORTS_READ_ON))}; AAI notes that its tables are compiled from data the airports provide and may be revised. AAI’s website does not state a reuse licence that we could find, so no licence is claimed here: not publicly verified. Flight schedules, delays and live status are not shown; check with your airline.</p>
    </section>`
  return layout({
    meta: {
      path: airportsPath,
      title: `Airports aaj aur kal: passengers at every Indian airport, ${AIRPORT_MONTH.label} | Bharat Build`,
      description: `${inr(h.passengers)} passengers at Indian airports in ${AIRPORT_MONTH.label}, airport by airport and state by state from AAI’s own tables, with the new airports Bharat Build tracks.`,
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build',
    },
    active: airportsPath,
    body,
  })
}

export const AIRPORTS_CSS = `
.ap-hero{border-left:4px solid #c084fc;padding-left:14px}
#ap-table td,#ap-table th,#ap-states td,#ap-states th{padding:6px 8px;text-align:left;vertical-align:top}
#ap-table td.num,#ap-states td.num,#ap-states th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
#ap-table caption{caption-side:bottom;text-align:left;padding:6px 8px;font-size:12px}
.ap-who{font-size:13px}
.ap-up{color:#3dffa8}.ap-down{color:#ff8a65}
.ap-top{padding-left:20px}.ap-top li{margin:4px 0}
.ap-kal h3{font-size:17px;margin:0 0 6px}
.ap-hero .kpis{grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
.ap-hero .kpis b{font-size:26px;white-space:nowrap;font-variant-numeric:tabular-nums}
`
