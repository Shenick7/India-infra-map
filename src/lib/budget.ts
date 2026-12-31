/**
 * "Budget 2027 special" (/budget): what the Union Budget gives infrastructure ministries and named
 * projects, year by year, with an empty Budget 2027-28 column that is filled on Budget day.
 * Plain HTML, readable without JavaScript. Figures come only from src/data/budget.ts.
 */
import {
  BUDGET_2027,
  BUDGET_COLUMNS,
  BUDGET_DOCS,
  BUDGET_LINES,
  GOV_TOTALS,
  MINISTRIES,
  SECTOR_LABEL,
  SPEECH_2026,
  type BudgetColumn,
  type BudgetDoc,
  type Figures,
  type Sector,
} from '../data/budget'
import { PROJECTS } from '../data/projects'
import { formatDate } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout } from './staticPages'

export const budgetPath = '/budget'

const SECTOR_ORDER: Sector[] = ['rail', 'roads', 'urban', 'aviation', 'ports', 'power', 'water']

export function docById(id: string): BudgetDoc {
  const doc = BUDGET_DOCS.find((d) => d.id === id)
  if (!doc) throw new Error(`Unknown budget document ${id}`)
  return doc
}

/** ₹ crore as printed, Indian digit grouping, no rounding. */
export function crore(value: number | undefined): string {
  if (value === undefined) return ''
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 })}`
}

/** "₹12.22 lakh crore" style for the headline cards (display only, figure itself is in the table). */
export function lakhCrore(value: number): string {
  return `₹${(value / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} lakh crore`
}

/** Difference between two printed Budget Estimates, as a plain sentence. */
export function changeText(values: Figures, from: BudgetColumn = 'be2526', to: BudgetColumn = 'be2627'): string {
  const a = values[from]
  const b = values[to]
  if (a === undefined || b === undefined || a === 0) return ''
  const diff = Math.round((b - a) * 100) / 100
  const pct = Math.round(((b - a) / a) * 1000) / 10
  if (diff === 0) return 'Same as last Budget'
  return `${diff > 0 ? 'Up' : 'Down'} ${crore(Math.abs(diff))} crore (${Math.abs(pct)}%) on last Budget`
}

function cells(values: Figures, docUrl: string): string {
  return BUDGET_COLUMNS.map((c) => {
    if (c.key === 'be2728') {
      const v = values[c.key]
      return v === undefined ? `<td class="bj-next"><span class="nv">Fills on Budget day</span></td>` : `<td class="bj-next"><b>${crore(v)}</b></td>`
    }
    const v = values[c.key]
    return v === undefined ? '<td><span class="nv">Not printed</span></td>' : `<td><a href="${esc(docUrl)}" rel="noopener" target="_blank">${crore(v)}</a></td>`
  }).join('')
}

function head(first: string): string {
  return `<thead><tr><th scope="col">${esc(first)}</th>${BUDGET_COLUMNS.map((c) => `<th scope="col"${c.key === 'be2728' ? ' class="bj-next"' : ''}>${esc(c.short)}</th>`).join('')}</tr></thead>`
}

function countdownBox(today: string): string {
  if (BUDGET_2027.presentedOn) {
    return `<p class="bj-count"><b>Budget ${esc(BUDGET_2027.year)} was presented on ${esc(formatDate(BUDGET_2027.presentedOn))}.</b> Its figures are in the last column.</p>`
  }
  const days = Math.round((Date.parse(`${BUDGET_2027.expectedOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000)
  return `<div class="bj-count" data-countdown="${BUDGET_2027.expectedOn}">
      <p><b data-days>${days > 0 ? days : 0}</b> <span>days to the Union Budget ${esc(BUDGET_2027.year)}</span></p>
      <p class="muted">Usually presented on ${esc(formatDate(BUDGET_2027.expectedOn))}. No official schedule had been published when this page was checked (${esc(
        formatDate(BUDGET_2027.checkedOn),
      )}). On Budget day the last column fills from the official documents, once they are read.</p>
    </div>`
}

function projectLinks(ids: string[] | undefined): string {
  if (!ids?.length) return ''
  const links = ids
    .map((id) => PROJECTS.find((p) => p.id === id))
    .filter((p) => p !== undefined)
    .map((p) => `<a href="${directoryPath(p)}">${esc(p.name)}</a>`)
  return links.length ? `<p class="bj-kal"><b>Kal:</b> ${links.join(', ')} on the projects tracker</p>` : ''
}

function sectorSection(sector: Sector): string {
  const label = SECTOR_LABEL[sector]
  const ministries = MINISTRIES.filter((m) => m.sector === sector)
  const lines = BUDGET_LINES.filter((l) => l.sector === sector)
  const speech = SPEECH_2026.filter((s) => s.sector === sector)
  const mRows = ministries
    .map((m) => {
      const url = docById(m.doc).url
      return `<tr><th scope="row">${esc(m.name)} <small>Demand ${m.demand}, total</small><small class="bj-chg">${esc(changeText(m.total))}</small></th>${cells(m.total, url)}</tr>
        <tr class="bj-sub"><th scope="row">of which capital (building assets)</th>${cells(m.capital, url)}</tr>`
    })
    .join('')
  const lRows = lines
    .map((l) => {
      const url = docById(l.doc).url
      return `<tr><th scope="row">${esc(l.name)}<small>${esc(l.note)}</small><small class="bj-chg">${esc(changeText(l.values))}</small>${projectLinks(l.projectIds)}</th>${cells(l.values, url)}</tr>`
    })
    .join('')
  return `<section class="bj-sector" id="${sector}" aria-labelledby="h-${sector}">
      <h2 id="h-${sector}"><span lang="hi">${esc(label.hi)}</span> · ${esc(label.en)}</h2>
      <div class="table-wrap"><table class="bj-table">
        <caption>₹ crore, as printed. Each figure links to the Budget document it comes from.</caption>
        ${head('Ministry or line')}
        <tbody>${mRows}${lRows}</tbody>
      </table></div>
      ${
        speech.length
          ? `<h3>Announced in the Budget 2026-27 speech</h3><ul class="bj-speech">${speech
              .map((s) => `<li><span class="tag">Para ${esc(s.para)}</span> ${esc(s.text)}</li>`)
              .join('')}</ul>`
          : ''
      }
    </section>`
}

function totalsCards(): string {
  return `<div class="kpis bj-kpis">${GOV_TOTALS.map(
    (t) => `<div><span lang="hi">${esc(t.hi)}</span><b>${lakhCrore(t.values.be2627 ?? 0)}</b><span>${esc(t.label)}, Budget 2026-27</span><small>${esc(
      changeText(t.values),
    )}</small></div>`,
  ).join('')}</div>
    <div class="table-wrap"><table class="bj-table">
      <caption>Whole Government of India, ₹ crore, from Budget at a Glance 2026-27</caption>
      ${head('Total')}
      <tbody>${GOV_TOTALS.map((t) => `<tr><th scope="row">${esc(t.label)}<small>${esc(t.note)}</small></th>${cells(t.values, docById(t.doc).url)}</tr>`).join('')}</tbody>
    </table></div>`
}

export function budgetBody(today: string): string {
  return `<section class="intro bj-hero">
      <p class="stamp"><span lang="hi">Budget special</span> · Union Budget ${esc(BUDGET_2027.year)}</p>
      <h1>What the Budget gives India’s roads, rail, metro, ports, power and water</h1>
      <p>Every rupee figure here is copied from the Union Budget documents on indiabudget.gov.in and links to the page it comes from. <b>Aaj</b> is what was actually spent and budgeted so far; <b>kal</b> is the Budget ${esc(
        BUDGET_2027.year,
      )} column, which fills on Budget day.</p>
      ${countdownBox(today)}
      <nav class="bj-jump" aria-label="Sectors">${SECTOR_ORDER.map((s) => `<a href="#${s}">${esc(SECTOR_LABEL[s].en)}</a>`).join('')}</nav>
    </section>
    <h2>The whole Budget</h2>
    ${totalsCards()}
    ${SECTOR_ORDER.map(sectorSection).join('')}
    <section class="credits"><h2>How to read this page</h2>
      <ul class="plain">
        <li><b>Actual</b> is money really spent. <b>Budget Estimate</b> is what was planned at the start of the year. <b>Revised Estimate</b> is the updated figure about ten months later.</li>
        <li>Ministry figures are net of recoveries, as each demand states. “Of which capital” is the part spent on building assets.</li>
        <li>“Up” or “down” compares the two Budget Estimates as printed. It is simple arithmetic on official figures, not a forecast.</li>
        <li>Where a document does not name a project or a city, this page does not split the money for it. Metro money, for example, is printed as one line for all cities.</li>
        <li>Source: Union Budget documents, Ministry of Finance, Government of India, <a href="https://www.indiabudget.gov.in" rel="noopener" target="_blank">indiabudget.gov.in</a>. Bharat Build cites each figure with a link; it does not copy the documents.</li>
        <li>Spotted a mistake? <a href="https://github.com/Shenick7/India-infra-map/issues/new?title=Budget%20correction" rel="noopener" target="_blank">Report a correction</a>.</li>
      </ul>
      <h3>Documents used</h3>
      <ol class="sources">${BUDGET_DOCS.map((d) => `<li><a href="${esc(d.url)}" rel="noopener" target="_blank">${esc(d.title)}</a></li>`).join('')}</ol>
    </section>`
}

export function budgetPage(today: string): string {
  return layout({
    meta: {
      path: budgetPath,
      title: `Budget ${BUDGET_2027.year} special: infrastructure money, year by year | Bharat Build`,
      description:
        'What the Union Budget gives railways, highways, metro, airports, ports, power and water, from the official Budget documents, with a Budget 2027-28 column that fills on Budget day.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build Budget special',
    },
    active: budgetPath,
    body: budgetBody(today),
  })
}

export const BUDGET_CSS = `
.bj-hero{border-left:4px solid var(--warn);padding-left:14px}
.bj-count{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:baseline;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:12px 0}
.bj-count p{margin:0}.bj-count b[data-days]{font-size:34px;color:var(--warn)}
.bj-jump{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.bj-jump a{border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:14px;text-decoration:none}
.bj-kpis{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}.bj-kpis b{font-size:26px}
.bj-kpis small{display:block;color:var(--muted);font-size:12px;margin-top:4px}
.bj-table th small{display:block;font-weight:400;color:var(--muted);font-size:12px}
.bj-table th small.bj-chg{color:var(--accent)}
.bj-table td{text-align:right;white-space:nowrap}.bj-table td a{text-decoration:none}
.bj-table .bj-sub th{font-weight:400;padding-left:22px;color:var(--muted)}
.bj-table .bj-next{background:color-mix(in srgb,var(--warn) 10%,transparent)}
.bj-kal{margin:4px 0 0;font-size:13px;font-weight:400}
.bj-speech{padding-left:18px}.bj-speech li{margin:6px 0}
`
