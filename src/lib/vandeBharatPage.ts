/**
 * /vande-bharat: every Vande Bharat and Namo Bharat service we can name from official sources,
 * with launch dates only where a release names the route. Plain HTML; a small filter in static.js.
 */
import { NAMO_BHARAT, VB_ANNOUNCED, VB_LAUNCHES, VB_SOURCES, VB_TOTALS, allServices, type Service } from '../data/vandeBharat'
import { PROJECTS } from '../data/projects'
import { formatDate } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout } from './staticPages'

export const vandeBharatPath = '/vande-bharat'

function src(id: string, label?: string): string {
  const s = VB_SOURCES[id]
  if (!s) throw new Error(`Unknown source ${id}`)
  return `<a class="src" href="${esc(s.url)}" rel="noopener" target="_blank">${esc(label ?? `${s.publisher}, ${formatDate(s.date)}`)}</a>`
}

/** Pairs of services (up and down) we can name, and whether that matches the Railways' count. */
export function reconcile(services: Service[] = allServices()) {
  const chairPairs = services.filter((s) => s.kind === 'chair-car').length
  const sleeperPairs = services.filter((s) => s.kind === 'sleeper').length
  return {
    chairPairs,
    sleeperPairs,
    matches: chairPairs * 2 === VB_TOTALS.chairCar && sleeperPairs * 2 === VB_TOTALS.sleeper,
  }
}

function serviceRow(s: Service, i: number): string {
  const launch = s.launch
    ? `${esc(formatDate(s.launch.date))} <small>${src(s.launch.source, 'source')}</small>`
    : '<span class="nv">Not linked to a release yet</span>'
  const kind = s.kind === 'sleeper' ? '<span class="tag vb-sl">Sleeper</span>' : '<span class="tag">Chair car</span>'
  return `<tr data-q="${esc(`${s.numbers ?? ''} ${s.name}`.toLowerCase())}"><td>${i + 1}</td><td class="vb-no">${esc(s.numbers ?? '—')}</td><td>${esc(s.name)}</td><td>${kind}</td><td>${launch}</td><td><small>${src(s.listedIn, s.listedIn === 'ls4076' ? 'Lok Sabha list' : 'PIB release')}</small></td></tr>`
}

export function vandeBharatPage(): string {
  const services = allServices()
  const r = reconcile(services)
  const dated = services.filter((s) => s.launch).length
  const nb = NAMO_BHARAT
  const project = PROJECTS.find((p) => p.id === nb.corridor.projectId)
  const timeline = [...VB_LAUNCHES]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(
      (e) => `<li class="tl"><span class="tl-date">${esc(formatDate(e.date))}</span> <b>${esc(e.what)}</b><br /><span class="muted">${esc(e.routes.join(' · '))}</span> <small>${src(e.source, 'source')}</small></li>`,
    )
    .join('')
  const body = `<section class="intro vb-hero">
      <p class="stamp"><span lang="hi">Aaj aur kal, ek jagah</span> · Trains running today and announced next</p>
      <h1>Vande Bharat and Namo Bharat tracker</h1>
      <p>Every Vande Bharat service we can name from official sources, with its train numbers and, where a release names the route, the day it was flagged off. Namo Bharat is below. Nothing here is from news reports or estimates.</p>
      <div class="kpis">
        <div><b>${VB_TOTALS.chairCar}</b><span>Vande Bharat chair car services</span></div>
        <div><b>${VB_TOTALS.sleeper}</b><span>Vande Bharat Sleeper services</span></div>
        <div><b>${nb.corridor.km} km</b><span>Delhi–Meerut Namo Bharat</span></div>
        <div><b>${nb.rapidRail.servicesRunning}</b><span>Namo Bharat Rapid Rail services</span></div>
      </div>
      <p class="muted">Counts as on ${esc(formatDate(VB_TOTALS.asOn))} from ${src(VB_TOTALS.source)}. One service runs one way, so a pair of train numbers is two services.</p>
    </section>

    <section>
      <h2>Find your train</h2>
      <p>${r.chairPairs} chair car and ${r.sleeperPairs} Sleeper pairs named below, which is ${r.chairPairs * 2 + r.sleeperPairs * 2} services. ${
        r.matches
          ? 'That matches the Railways’ own count.'
          : '<b>That does not match the Railways’ own count</b>, so some services are missing from the official lists we could read.'
      } ${dated} of them have a launch date linked to the release that announced them; for the rest the page says so rather than guessing.</p>
      <form class="filters" role="search" data-nosubmit><label>Search by station or train number <input type="search" data-filter="vb-table" placeholder="Station or number, e.g. Howrah or 20665" autocomplete="off" /></label><p class="hint" data-filter-count="vb-table"></p></form>
      <div class="table-wrap"><table id="vb-table"><thead><tr><th>#</th><th>Train numbers</th><th>Route</th><th>Type</th><th>Flagged off</th><th>Listed in</th></tr></thead><tbody>${services.map(serviceRow).join('')}</tbody></table></div>
      <p class="muted">Route names are printed as in the official list (for example “Amb Andura”). Stations in a release’s route can differ from the list when a service was later extended, so no date is linked in those cases.</p>
    </section>

    <section>
      <h2>Launch timeline</h2>
      <ol class="timeline">${timeline}</ol>
    </section>

    <section class="vb-nb">
      <p class="stamp">Namo Bharat</p>
      <h2>${esc(nb.corridor.name)}</h2>
      <ul class="events">${nb.corridor.events.map((e) => `<li><b>${esc(formatDate(e.date))}</b> ${esc(e.text)} <small>${src(e.source, 'source')}</small></li>`).join('')}</ul>
      <p>${esc(nb.corridor.riders.text)}, as of ${esc(formatDate(nb.corridor.riders.asOf))} <small>${src(nb.corridor.riders.source, 'source')}</small>.</p>
      <p>${project ? `<a href="${directoryPath(project)}">Project page</a> · ` : ''}<a href="/transit/meerut">Meerut Metro and Namo Bharat on the transit side</a></p>
      <h3>Namo Bharat Rapid Rail</h3>
      <p>${esc(nb.rapidRail.note)} <small>${src(nb.rapidRail.source, 'source')}</small></p>
      <ul class="events">${nb.rapidRail.events.map((e) => `<li><b>${esc(formatDate(e.date))}</b> ${esc(e.text)} <small>${src(e.source, 'source')}</small></li>`).join('')}</ul>
      <h3>Next Namo Bharat corridors</h3>
      <ul class="events">${nb.next.map((n) => `<li><b>${esc(n.what)}</b>: ${esc(n.status)} <small>${src(n.source, 'source')}</small></li>`).join('')}</ul>
    </section>

    <section class="future-wrap">
      <p class="stamp">Kal · announced next</p>
      <h2>Officially announced, not yet running here</h2>
      <ul class="cards">${VB_ANNOUNCED.map((a) => `<li class="card future"><h3>${esc(a.what)}</h3><p class="muted">${esc(a.status)}</p><p><small>${src(a.source)}</small></p></li>`).join('')}</ul>
    </section>

    <section class="credits"><h2>Sources</h2>
      <ul class="plain">${Object.values(VB_SOURCES)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((s) => `<li>${esc(s.publisher)}: <a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.title)}</a>, ${esc(formatDate(s.date))}</li>`)
        .join('')}</ul>
      <p class="muted">Live running status and seat availability are not shown: there is no official open feed for them. Check with Indian Railways before you travel.</p>
    </section>`
  return layout({
    meta: {
      path: vandeBharatPath,
      title: 'Vande Bharat and Namo Bharat tracker: every service, from official sources | Bharat Build',
      description: `All ${VB_TOTALS.chairCar + VB_TOTALS.sleeper} Vande Bharat services and the Namo Bharat corridors, with train numbers and launch dates from Lok Sabha answers and PIB releases.`,
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build',
    },
    active: vandeBharatPath,
    body,
  })
}

export const VANDE_BHARAT_CSS = `
.vb-hero{border-left:4px solid #ff8a3d;padding-left:14px}
.vb-no{font-variant-numeric:tabular-nums;white-space:nowrap}
.vb-sl{border-color:#b18cff}
.vb-nb{margin-top:28px;border-top:1px solid var(--line);padding-top:6px}
#vb-table td,#vb-table th{padding:6px 8px;text-align:left;vertical-align:top}
`
