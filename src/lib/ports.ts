/**
 * "Bandargah aur jalmarg" (/ports): India's major ports and national waterways today, beside the
 * port projects coming next. Plain HTML, readable without JavaScript. Figures come only from
 * src/data/ports.ts, each linked to its official source.
 */
import {
  BUDGET_WATERWAYS,
  CARGO_COLUMNS,
  CARGO_TOTALS,
  COMING_NEXT,
  MAJOR_PORT_COUNT,
  MAJOR_PORTS,
  PORT_HEADLINES,
  PORT_SOURCES,
  PORTS_CHECKED_ON,
  SAGARMALA_FIGURES,
  WATERWAY_FIGURES,
  WATERWAYS,
  type CargoRow,
  type ComingProject,
  type Figure,
  type PortSource,
} from '../data/ports'
import { PROJECTS } from '../data/projects'
import { formatDate } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout } from './staticPages'

export const portsPath = '/ports'

export function sourceById(id: string): PortSource {
  const s = PORT_SOURCES.find((x) => x.id === id)
  if (!s) throw new Error(`Unknown ports source ${id}`)
  return s
}

/** Tonnes as printed, with Indian digit grouping. No rounding. */
export function tonnes(value: number): string {
  return value.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

/** Growth as printed, with two decimals and a sign. */
export function growth(value: number): string {
  const s = value.toFixed(2)
  return `${value > 0 ? '+' : ''}${s}%`
}

function srcDate(s: PortSource): string {
  if (!s.date) return ''
  return s.dateLabel ? `${s.dateLabel} ${formatDate(s.date)}` : formatDate(s.date)
}

function srcLink(id: string, short = false): string {
  const s = sourceById(id)
  const d = srcDate(s)
  const label = short ? s.publisher : `${s.publisher}: ${s.title}`
  return `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(label)}</a>${d ? `, ${esc(d)}` : ''}`
}

function figureCard(f: Figure): string {
  return `<div class="pw-fig"><b>${esc(f.value)}</b><span>${esc(f.label)}</span><small>${esc(f.asOn)} · ${srcLink(f.source, true)}</small>${
    f.note ? `<small class="pw-note">${esc(f.note)}</small>` : ''
  }</div>`
}

function cargoCells(row: CargoRow, source: string): string {
  const url = esc(sourceById(source).url)
  return `<td><a href="${url}" rel="noopener" target="_blank">${tonnes(row.tonnes)}</a></td><td class="${row.growth < 0 ? 'pw-down' : 'pw-up'}">${growth(row.growth)}</td>`
}

function portsTable(): string {
  const rows = MAJOR_PORTS.map(
    (p) => `<tr><th scope="row">${esc(p.name)}${p.aka ? `<small>${esc(p.aka)}</small>` : ''}${p.note ? `<small class="pw-note">${esc(p.note)}</small>` : ''}</th>
      <td>${esc(p.state)}<small><a href="${esc(sourceById(p.stateSource).url)}" rel="noopener" target="_blank">source</a>${
        p.stateNote ? ` · ${esc(p.stateNote)}` : ''
      }</small></td>
      ${cargoCells(p.fy2526, CARGO_COLUMNS.fy2526.source)}${cargoCells(p.aprNov2627, CARGO_COLUMNS.aprNov2627.source)}</tr>`,
  ).join('')
  const total = `<tr class="pw-total"><th scope="row">Total, all Major Ports<small>As printed in the tables (not added up here)</small></th><td></td>
      ${cargoCells(CARGO_TOTALS.fy2526, CARGO_COLUMNS.fy2526.source)}${cargoCells(CARGO_TOTALS.aprNov2627, CARGO_COLUMNS.aprNov2627.source)}</tr>`
  return `<div class="table-wrap"><table class="pw-table">
      <caption>Cargo in tonnes and growth on the same period a year earlier, as printed in the Ministry of Ports, Shipping and Waterways tables. ${esc(
        CARGO_COLUMNS.fy2526.mark,
      )}. Each figure links to its table.</caption>
      <thead><tr><th scope="col">Port</th><th scope="col">State</th><th scope="col">${esc(CARGO_COLUMNS.fy2526.label)}</th><th scope="col">Growth</th><th scope="col">${esc(
        CARGO_COLUMNS.aprNov2627.label,
      )}</th><th scope="col">Growth</th></tr></thead>
      <tbody>${rows}${total}</tbody>
    </table></div>`
}

function comingCard(c: ComingProject): string {
  const project = c.projectId ? PROJECTS.find((p) => p.id === c.projectId) : undefined
  return `<li class="card pw-coming" id="${esc(c.id)}">
      <h3>${esc(c.name)}</h3>
      <p class="pw-where">${esc(c.where)}</p>
      <ul class="pw-facts">${c.facts
        .map((f) => `<li><b>${esc(f.value)}</b> ${esc(f.label)} <small>(${esc(f.asOn)}, ${srcLink(f.source, true)})</small></li>`)
        .join('')}</ul>
      ${c.conflict ? `<p class="pw-conflict"><span class="tag">Sources differ</span> ${esc(c.conflict)}</p>` : ''}
      ${project ? `<p class="pw-kal"><b>Kal:</b> <a href="${directoryPath(project)}">${esc(project.name)}</a> on the projects tracker</p>` : ''}
      <p class="muted pw-small">Targets are what the source states, not promises.</p>
    </li>`
}

function waterwaysTable(): string {
  return `<div class="table-wrap"><table class="pw-table pw-nw">
      <caption>Lengths only where an official page states them, with that page’s date.</caption>
      <thead><tr><th scope="col">Waterway</th><th scope="col">Stretch</th><th scope="col">Length</th><th scope="col">Source</th></tr></thead>
      <tbody>${WATERWAYS.map(
        (w) => `<tr><th scope="row">${esc(w.code)}<small>${esc(w.name)}</small></th><td>${esc(w.stretch)}${w.note ? `<small class="pw-note">${esc(w.note)}</small>` : ''}</td><td>${
          w.length ? esc(w.length) : '<span class="nv">Not published</span>'
        }</td><td>${srcLink(w.source, true)}</td></tr>`,
      ).join('')}</tbody>
    </table></div>`
}

export function portsBody(): string {
  const count = MAJOR_PORT_COUNT
  const linkOnly = PORT_SOURCES.filter((s) => s.reuse === 'link')
  const used = PORT_SOURCES.filter((s) => s.reuse === 'free')
  return `<section class="intro pw-hero">
      <p class="stamp"><span lang="hi">Bandargah aur jalmarg</span> · Ports and waterways</p>
      <h1>India’s ports and waterways: what runs today, and what is coming</h1>
      <p><b>Aaj</b> is the cargo India’s Major Ports handle and the waterways already running. <b>Kal</b> is the new ports and terminals being built. Every figure is copied from PIB, the Ministry of Ports, Shipping and Waterways or the Union Budget, and links to its source. Where two official sources differ, both are shown. Checked on ${esc(
        formatDate(PORTS_CHECKED_ON),
      )}.</p>
      <nav class="pw-jump" aria-label="Sections"><a href="#aaj">Ports today</a><a href="#kal">Coming next</a><a href="#jalmarg">Waterways</a><a href="#sagarmala">Sagarmala</a><a href="#credits">Sources</a></nav>
    </section>

    <section id="aaj" aria-labelledby="h-aaj">
      <h2 id="h-aaj"><span lang="hi">Aaj</span> · Major Ports today</h2>
      <p class="pw-quote">“${esc(count.quote)}” <small>${srcLink(count.source)}</small></p>
      <p class="muted">${esc(count.note)}</p>
      <div class="pw-figs">${PORT_HEADLINES.map(figureCard).join('')}</div>
      <h3>Port by port</h3>
      ${portsTable()}
    </section>

    <section id="kal" aria-labelledby="h-kal">
      <h2 id="h-kal"><span lang="hi">Kal</span> · Coming next</h2>
      <p>New ports and big terminals with an official approval, contract or progress figure.</p>
      <ul class="cards pw-cards">${COMING_NEXT.map(comingCard).join('')}</ul>
    </section>

    <section id="jalmarg" aria-labelledby="h-jalmarg">
      <h2 id="h-jalmarg"><span lang="hi">Jalmarg</span> · National Waterways</h2>
      <div class="pw-figs">${WATERWAY_FIGURES.map(figureCard).join('')}</div>
      <h3>Main waterways</h3>
      ${waterwaysTable()}
      <h3>Announced in the Budget 2026-27 speech</h3>
      <p><span class="tag">Para ${esc(BUDGET_WATERWAYS.para)}</span> ${esc(BUDGET_WATERWAYS.text)} <small>(in short; ${srcLink(BUDGET_WATERWAYS.source, true)})</small></p>
      <p class="pw-kal"><a href="/budget#ports">What the Budget gives ports and waterways</a>, year by year, on the Budget special.</p>
    </section>

    <section id="sagarmala" aria-labelledby="h-sagarmala">
      <h2 id="h-sagarmala">Sagarmala</h2>
      <p>The Ministry of Ports, Shipping and Waterways programme for port-led development.</p>
      <div class="pw-figs">${SAGARMALA_FIGURES.map(figureCard).join('')}</div>
      <p class="muted">The Sagarmala website has its own project counts, which are not copied here because its reuse terms are not stated: <a href="${esc(
        sourceById('sagarmala-site').url,
      )}" rel="noopener" target="_blank">see them on sagarmala.gov.in</a>.</p>
    </section>

    <section class="credits" id="credits"><h2>Sources and credits</h2>
      <ul class="plain">
        <li>Figures are copied as printed. Ministry cargo tables for FY 2025-26 and April-November 2026-27 are advance estimates (A); the year-earlier columns are provisional (P). They may change when final figures come out.</li>
        <li>Growth is the percentage printed in the table, not worked out here. Totals are the printed totals.</li>
        <li>Reuse: PIB (pib.gov.in) and the Ministry of Ports, Shipping and Waterways (shipmin.gov.in) allow free reproduction with the source prominently acknowledged; this page credits each figure to them. The Union Budget documents are cited with a link.</li>
        <li>JNPA (jnport.gov.in) and sansad.in reserve their rights or ask for permission, so they are only linked below and nothing on this page is copied from them. The same facts are taken from PIB where PIB publishes them.</li>
        <li>Spotted a mistake? <a href="https://github.com/Shenick7/India-infra-map/issues/new?title=Ports%20correction" rel="noopener" target="_blank">Report a correction</a>.</li>
      </ul>
      <h3>Sources used</h3>
      <ol class="sources">${used.map((s) => `<li>${srcLink(s.id)}</li>`).join('')}</ol>
      <h3>Further reading (linked only, not copied)</h3>
      <ul class="sources">${linkOnly.map((s) => `<li>${srcLink(s.id)}</li>`).join('')}</ul>
    </section>`
}

export function portsPage(): string {
  return layout({
    meta: {
      path: portsPath,
      title: 'Ports and waterways: cargo today, new ports coming | Bharat Build',
      description:
        'Cargo at India’s 12 operational Major Ports, the National Waterways running today, and Vadhavan, Galathea Bay, Tuna-Tekra and other port projects coming next, from official sources only.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build: ports and waterways',
    },
    active: portsPath,
    body: portsBody(),
  })
}

export const PORTS_CSS = `
.pw-hero{border-left:4px solid #4cc3ff;padding-left:14px}
.pw-hero h1{font-size:clamp(26px,4.6vw,40px);margin:8px 0}
.pw-jump{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.pw-jump a{border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:14px;text-decoration:none}
.pw-quote{font-size:17px;margin:8px 0}.pw-quote small{display:block;font-size:13px;color:var(--muted)}
.pw-figs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin:12px 0}
.pw-fig{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px}
.pw-fig b{display:block;font-size:24px}.pw-fig span{display:block;font-size:14px;margin:2px 0}
.pw-fig small{display:block;color:var(--muted);font-size:12px;margin-top:4px}
.pw-note{color:var(--warn)!important;font-size:12px}
.pw-table th small,.pw-table td small{display:block;font-weight:400;color:var(--muted);font-size:12px}
.pw-table td{white-space:nowrap}.pw-table td a{text-decoration:none}.pw-table td small{white-space:normal;max-width:260px}
.pw-table .pw-up{color:var(--ok)}.pw-table .pw-down{color:var(--warn)}
.pw-table .pw-total th,.pw-table .pw-total td{font-weight:700;border-top:2px solid var(--line)}
.pw-nw td{white-space:normal}
.pw-cards{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}
.pw-coming{border-top:3px solid #4cc3ff}.pw-coming h3{margin:0 0 2px;font-size:17px}
.pw-where{margin:0 0 6px;color:var(--muted);font-size:13px}
.pw-facts{padding-left:18px;margin:6px 0}.pw-facts li{margin:4px 0;font-size:14px}.pw-facts small{color:var(--muted)}
.pw-conflict{font-size:13px}.pw-kal{font-size:14px;border-top:1px dashed var(--line);padding-top:6px}
.pw-small{font-size:12px;margin:4px 0 0}
`
