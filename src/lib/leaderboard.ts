/**
 * State leaderboard: metro running today (official city figures) and, among the projects
 * Bharat Build tracks, projects finished and projects delayed. Plain HTML, no JavaScript.
 */
import { METRO_LENGTH, METRO_LENGTH_SOURCE, type MetroLengthRow } from '../data/metroLength'
import type { Project } from '../data/types'
import { allStateStats, delayInfo, formatDate, recordFor, sourceById, type StateStats } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout, statePath } from './staticPages'

export const leaderboardPath = '/leaderboard'

/** Adds km figures in metres so 120.7 + 40.022 + 56.56 is exactly 217.282. */
export function sumKm(values: number[]): number {
  return values.reduce((total, km) => total + Math.round(km * 1000), 0) / 1000
}

export function formatKm(km: number): string {
  return `${km.toLocaleString('en-IN', { maximumFractionDigits: 3 })} km`
}

export interface StateMetro {
  state: string
  km: number
  rows: MetroLengthRow[]
}

/**
 * States whose every metro figure belongs to that state alone. A state that shares a figure
 * with another (Delhi, Haryana and Uttar Pradesh share the NCR figure) is left out, because
 * any total for it would be a guess.
 */
export function metroByState(rows: MetroLengthRow[] = METRO_LENGTH): { ranked: StateMetro[]; shared: MetroLengthRow[]; unsplit: string[] } {
  const shared = rows.filter((r) => r.states.length > 1)
  const unsplit = [...new Set(shared.flatMap((r) => r.states))].sort((a, b) => a.localeCompare(b))
  const byState = new Map<string, MetroLengthRow[]>()
  for (const row of rows) {
    if (row.states.length !== 1 || unsplit.includes(row.states[0])) continue
    const list = byState.get(row.states[0]) ?? []
    list.push(row)
    byState.set(row.states[0], list)
  }
  const ranked = [...byState.entries()]
    .map(([state, list]) => ({ state, rows: list, km: sumKm(list.map((r) => r.km)) }))
    .sort((a, b) => b.km - a.km || a.state.localeCompare(b.state))
  return { ranked, shared, unsplit }
}

/** Fully open, and the latest documented opening comes from an official source. */
export function officiallyOpen(project: Project): boolean {
  if (project.status !== 'Operational') return false
  const record = recordFor(project)
  const last = [...record.milestones].filter((m) => m.kind === 'actual').sort((a, b) => a.date.localeCompare(b.date)).at(-1)
  return !!last && !!sourceById(record, last.source)?.official
}

/** A documented delay where both the original and the latest target come from official sources. */
export function officiallyDelayed(project: Project): boolean {
  const record = recordFor(project)
  if (!delayInfo(record)) return false
  return !!sourceById(record, record.originalTarget?.source)?.official && !!sourceById(record, record.latestTarget?.source)?.official
}

/** Standard competition ranking: equal values share a rank (1, 2, 2, 4). */
export function ranks(values: number[]): number[] {
  return values.map((v) => values.filter((x) => x > v).length + 1)
}

function countTable(
  stats: StateStats[],
  pick: (s: StateStats) => Project[],
  caption: string,
  label: string,
): string {
  const rows = stats
    .map((s) => ({ s, list: pick(s) }))
    .filter((x) => x.list.length > 0)
    .sort((a, b) => b.list.length - a.list.length || a.s.state.localeCompare(b.s.state))
  const r = ranks(rows.map((x) => x.list.length))
  return `<div class="table-wrap"><table class="lb">
    <caption>${esc(caption)}</caption>
    <thead><tr><th scope="col">Rank</th><th scope="col">State or UT</th><th scope="col">${esc(label)}</th><th scope="col">Which projects (each page lists its sources)</th></tr></thead>
    <tbody>${rows
      .map(
        (x, i) =>
          `<tr><td class="rank">${r[i]}</td><th scope="row"><a href="${statePath(x.s.state)}">${esc(x.s.state)}</a></th><td class="num">${x.list.length}</td><td>${x.list
            .map((p) => `<a href="${directoryPath(p)}">${esc(p.shortName || p.name)}</a>`)
            .join(', ')}</td></tr>`,
      )
      .join('')}</tbody></table></div>`
}

export function leaderboardPage(projects: Project[]): string {
  const src = METRO_LENGTH_SOURCE
  const { ranked, shared, unsplit } = metroByState()
  const metroRanks = ranks(ranked.map((s) => s.km))
  const listedTotal = sumKm(METRO_LENGTH.map((r) => r.km))
  const max = Math.max(...ranked.map((s) => s.km), ...shared.map((r) => r.km))
  const bar = (km: number) => `<span class="bar" aria-hidden="true"><i style="width:${Math.round((km / max) * 100)}%"></i></span>`
  const cite = `<a href="${esc(src.url)}" rel="noopener" target="_blank">${esc(src.publisher)}, ${esc(formatDate(src.published))}</a> <span class="tag">Official</span>`
  const stats = allStateStats(projects)
  const finished = (s: StateStats) => s.projects.filter(officiallyOpen)
  const delayed = (s: StateStats) => s.projects.filter(officiallyDelayed)
  const openNews = projects.filter((p) => p.status === 'Operational' && !officiallyOpen(p))
  const anyDelayed = projects.some(officiallyDelayed)
  const newsDelays = projects.filter((p) => delayInfo(recordFor(p)) && !officiallyDelayed(p)).length

  const body = `
    <section class="intro">
      <p class="stamp">Aaj aur kal · state leaderboard</p>
      <h1>State leaderboard</h1>
      <p>Which states run the most metro today, and which have finished the most of the projects Bharat Build tracks. Only official sources are used: government releases, ministries and implementing agencies.</p>
    </section>

    <section aria-labelledby="lb-metro">
      <h2 id="lb-metro">1. Metro running today, by state</h2>
      <p>Operational length as the Housing Ministry gave it to the Rajya Sabha on ${esc(formatDate(src.published))}: about ${src.totalKm.toLocaleString('en-IN')} km in ${src.cities} cities. Source: ${cite}. ${esc(src.basis)}</p>
      <div class="table-wrap"><table class="lb">
        <caption>States ranked by operational metro length (states whose figures belong to them alone)</caption>
        <thead><tr><th scope="col">Rank</th><th scope="col">State</th><th scope="col">Operational length</th><th scope="col">Cities in the figure</th></tr></thead>
        <tbody>${ranked
          .map(
            (s, i) =>
              `<tr><td class="rank">${metroRanks[i]}</td><th scope="row"><a href="${statePath(s.state)}">${esc(s.state)}</a></th><td class="num">${esc(formatKm(s.km))} ${bar(s.km)}</td><td>${s.rows
                .map((r) => `${r.transitCity ? `<a href="/transit/${r.transitCity}">${esc(r.name)}</a>` : esc(r.name)} ${esc(formatKm(r.km))}`)
                .join(' + ')}</td></tr>`,
          )
          .join('')}</tbody></table></div>
      <h3>Shared figures, not given to one state</h3>
      <p>The annexure gives one figure for Delhi and its NCR cities together, and one for the Namo Bharat line, without splitting them by state. So ${esc(
        unsplit.join(', ').replace(/, ([^,]*)$/, ' and $1'),
      )} are not ranked above: any state total for them would be a guess.</p>
      <ul class="plain lb-shared">${shared
        .map(
          (r) =>
            `<li><b>${esc(r.name)}</b>: ${esc(formatKm(r.km))} ${bar(r.km)} <span class="muted">(${esc(r.states.join(', '))})</span>${
              r.transitCity ? ` · <a href="/transit/${r.transitCity}">see what runs</a>` : ''
            }</li>`,
        )
        .join('')}</ul>
      <p class="muted">Uttar Pradesh also has ${esc(formatKm(sumKm(METRO_LENGTH.filter((r) => r.states.length === 1 && r.states[0] === 'Uttar Pradesh').map((r) => r.km))))} outside the NCR (${METRO_LENGTH.filter(
        (r) => r.states.length === 1 && r.states[0] === 'Uttar Pradesh',
      )
        .map((r) => `${esc(r.name)} ${esc(formatKm(r.km))}`)
        .join(', ')}), shown here but not ranked, because its NCR share is unknown. The figures listed add up to ${esc(
        formatKm(listedTotal),
      )}, against the ${src.totalKm.toLocaleString('en-IN')} km total the release gives.</p>
    </section>

    <section aria-labelledby="lb-done">
      <h2 id="lb-done">2. Projects finished, among the ones tracked here</h2>
      <p class="warn">These counts cover only the ${projects.length} projects Bharat Build tracks, not every project in a state. A state with fewer here may simply have fewer tracked projects. A project that crosses states counts in each.</p>
      <p>A project counts only when it is fully open and its opening is documented by an official source (PIB, a ministry or the implementing agency). The opening source is on each project page.</p>
      ${countTable(stats, finished, 'States by tracked projects that are fully open, with an official opening record', 'Finished')}
      ${openNews.length ? `<p class="muted">Left out because their opening is documented only in news reports so far: ${openNews
        .map((p) => `<a href="${directoryPath(p)}">${esc(p.shortName || p.name)}</a>`)
        .join(', ')}.</p>` : ''}
    </section>

    <section aria-labelledby="lb-late">
      <h2 id="lb-late">3. Projects delayed, among the ones tracked here</h2>
      <p>“Delayed” would count a project only when both its original and its latest completion target come from official sources and the later one is later.</p>
      ${anyDelayed ? countTable(stats, delayed, 'States by tracked projects with an officially documented delay', 'Delayed') : `<p class="warn">No ranking yet. None of the tracked projects has both targets from an official source, so no state can be ranked on delays without leaning on news reports. ${newsDelays} delay${newsDelays === 1 ? ' is' : 's are'} documented from news reports on <a href="/accountability">Delays &amp; costs</a>, clearly labelled there.</p>`}
    </section>

    <section class="today-link"><p class="stamp">Aaj aur kal, ek jagah</p><p>Every state has its own page: <a href="/states">all state dashboards</a>. What runs today is on <a href="/transit">Transit</a>; what is being built is on <a href="/projects">Projects</a>.</p></section>`

  return layout({
    meta: {
      path: leaderboardPath,
      title: 'State leaderboard: metro length, projects finished and delayed | Bharat Build',
      description: `Indian states ranked by operational metro length (Housing Ministry figures, ${formatDate(src.published)}), with tracked projects finished, from official sources only.`,
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build state leaderboard',
    },
    active: leaderboardPath,
    body,
  })
}

export const LEADERBOARD_CSS = `
.lb td.rank{font-weight:700;font-size:18px;text-align:center;width:3.5em}
.lb td.num{white-space:nowrap;font-variant-numeric:tabular-nums}
.lb .bar,.lb-shared .bar{display:inline-block;vertical-align:middle;width:90px;height:8px;border-radius:4px;background:var(--line);margin-left:8px;overflow:hidden}
.lb .bar i,.lb-shared .bar i{display:block;height:100%;background:linear-gradient(90deg,#f0b429,#3ee0ff 60%,#3dffa8)}
.lb-shared li{margin:6px 0}
`
