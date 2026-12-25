import { CATEGORY_META, type Category, type Project } from '../data/types'
import { formatHours, hasTimeComparison, hoursSaved } from './filters'
import { buildInsights } from './insights'
import { projectPath } from './share'

/**
 * Crawlable, JavaScript-free pages generated at build time from the same
 * dataset as the map: a full project directory and an insights dashboard.
 * Nothing here is hand-written per project, so it cannot drift from the map.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const STATIC_CSS = `
  *{box-sizing:border-box} body{margin:0;overflow-x:hidden;background:#07090d;color:#e8eef7;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.55}
  main{width:100%;max-width:880px;margin:0 auto;padding:24px 18px 64px}
  a{color:#3ee0ff} h1{font-size:28px;margin:8px 0 4px} h2{font-size:20px;margin:32px 0 10px}
  h3{font-size:16px;margin:22px 0 6px} .muted{color:#a7b4c6;font-size:14px}
  nav{display:flex;gap:14px;flex-wrap:wrap;font-size:14px;margin-bottom:8px}
  .card{overflow-wrap:anywhere;border:1px solid rgba(232,238,247,.12);border-radius:14px;padding:14px 16px;margin:10px 0;background:#0d1219}
  .card h3{margin:0 0 4px} .card p{margin:3px 0;font-size:14px}
  .tbl{overflow-x:auto} table{border-collapse:collapse;width:100%;font-size:14px;margin:10px 0}
  th,td{border-bottom:1px solid rgba(232,238,247,.12);padding:7px 8px;text-align:left}
  td.n,th.n{text-align:right} .badge{font-size:12px;border:1px solid rgba(232,238,247,.25);border-radius:999px;padding:2px 8px}
  ul{padding-left:20px} li{margin:4px 0;font-size:14px}
  @media (max-width:560px){table{font-size:13px}th,td{padding:6px 5px}}
`

function shell(body: string): string {
  return `<style>${STATIC_CSS}</style><main>
<nav aria-label="Bharat Build"><a href="/">Map</a><a href="/projects">All projects</a><a href="/insights">Insights</a></nav>
${body}
<footer class="muted"><p>Bharat Build — A Shenick Jain Product. Unofficial; not affiliated with the Government of India. Project facts checked 25 December 2026 against public agency releases and news reports. Opening dates are announced targets and can shift. Map lines are indicative, not surveyed alignments.</p></footer>
</main>`
}

function projectCard(project: Project): string {
  const saved = hasTimeComparison(project)
    ? `Saves ${formatHours(hoursSaved(project))} (${escapeHtml(project.travelTimeBefore ?? '')} → ${escapeHtml(project.travelTimeAfter ?? '')})`
    : 'Time saving: not publicly verified'
  const cost =
    project.estimatedCostCrore !== null
      ? `₹${project.estimatedCostCrore.toLocaleString('en-IN')} crore`
      : 'Not publicly verified'
  const sources =
    project.sources && project.sources.length > 0
      ? project.sources
          .map((s) => `<a href="${escapeHtml(s.url)}" rel="noreferrer">${escapeHtml(s.label)}</a>`)
          .join(' · ')
      : 'No direct source link yet'
  return `<article class="card">
<h3><a href="${projectPath(project)}">${escapeHtml(project.name)}</a></h3>
<p><span class="badge">${escapeHtml(project.status)}</span> ${escapeHtml(CATEGORY_META[project.category].label)} · ${escapeHtml(project.states.join(', '))}</p>
<p>Opening: ${escapeHtml(project.expectedOpening)} · Authority: ${escapeHtml(project.sourceAgency)} · Cost: ${cost}</p>
<p>${saved}</p>
<p class="muted">Sources: ${sources} · Checked ${escapeHtml(project.asOf)}</p>
</article>`
}

export function directoryBody(projects: Project[]): string {
  const groups = (Object.keys(CATEGORY_META) as Category[])
    .map((category) => {
      const items = projects
        .filter((p) => p.category === category)
        .sort((a, b) => a.name.localeCompare(b.name))
      return `<h2>${escapeHtml(CATEGORY_META[category].label)} (${items.length})</h2>\n${items.map(projectCard).join('\n')}`
    })
    .join('\n')
  return shell(
    `<h1>All ${projects.length} tracked projects</h1>
<p class="muted">The full Bharat Build directory — no map or JavaScript needed. Every figure comes from the same dataset as the <a href="/">interactive map</a>. Where a figure is not publicly verified, it says so.</p>
${groups}`,
  )
}

export function insightsBody(projects: Project[]): string {
  const insights = buildInsights(projects)
  const c = insights.completeness
  const categoryRows = insights.byCategory
    .map((row) => `<tr><td>${escapeHtml(row.label)}</td><td class="n">${row.count}</td></tr>`)
    .join('')
  const statusRows = insights.byStatus
    .map((row) => `<tr><td>${escapeHtml(row.status)}</td><td class="n">${row.count}</td></tr>`)
    .join('')
  const stateRows = insights.byState
    .map(
      (row) =>
        `<tr><td>${escapeHtml(row.state)}</td><td class="n">${row.total}</td><td class="n">${row.operational}</td><td class="n">${row.partiallyOpen}</td><td class="n">${row.underConstruction}</td><td class="n">${row.planned}</td></tr>`,
    )
    .join('')
  const yearBlocks = insights.openingsByYear
    .map((row) => {
      const kind = row.year <= 2026 ? 'Opened or opening' : 'Announced target — can shift'
      const items = row.projects
        .map(
          (p) =>
            `<li><a href="${projectPath(p)}">${escapeHtml(p.name)}</a> — ${escapeHtml(p.status)}, ${escapeHtml(p.expectedOpening)}</li>`,
        )
        .join('')
      return `<h3>${row.year} <span class="muted">(${kind})</span></h3><ul>${items}</ul>`
    })
    .join('\n')
  const missingCost = projects.filter((p) => p.estimatedCostCrore === null)
  const missingSources = projects.filter((p) => (p.sources?.length ?? 0) === 0)
  const nameList = (list: Project[]) =>
    list.map((p) => `<a href="${projectPath(p)}">${escapeHtml(p.shortName)}</a>`).join(', ') || 'None'

  return shell(
    `<h1>Bharat Build insights</h1>
<p class="muted">Computed from the ${insights.total} flagship projects tracked on Bharat Build. This is a curated flagship list, not every project in India — counts below describe our coverage, so they are not state rankings or national totals. A project serving several states is counted in each state it serves.</p>
<h2>By category</h2><table><tr><th>Category</th><th class="n">Projects</th></tr>${categoryRows}</table>
<h2>By status</h2><table><tr><th>Status</th><th class="n">Projects</th></tr>${statusRows}</table>
<h2>By state served</h2>
<div class="tbl"><table><tr><th>State</th><th class="n">Tracked</th><th class="n">Operational</th><th class="n">Partly open</th><th class="n">Building</th><th class="n">Planned</th></tr>${stateRows}</table></div>
<h2>Openings timeline</h2>
<p class="muted">Years up to 2026 are openings that have happened or are due; later years are announced targets, not guarantees.</p>
${yearBlocks}
<h2>Data completeness</h2>
<table>
<tr><th>Field</th><th class="n">Projects with a verified figure</th></tr>
<tr><td>Direct source links (${c.sourceLinks} links)</td><td class="n">${c.withSources} of ${insights.total}</td></tr>
<tr><td>Project cost</td><td class="n">${c.withCost} of ${insights.total}</td></tr>
<tr><td>Length</td><td class="n">${c.withLength} of ${insights.total}</td></tr>
<tr><td>Before/after travel time</td><td class="n">${c.withTimeComparison} of ${insights.total}</td></tr>
<tr><td>Official completion %</td><td class="n">${c.withCompletionPct} of ${insights.total}</td></tr>
</table>
<h2>Delay and cost transparency</h2>
<p>Original announced targets and original approved budgets are not yet tracked separately from the latest official figures, so delay and cost-overrun comparisons are <strong>not publicly verified</strong> here rather than guessed. Completion percentages are shown only where an official figure exists; they are never inferred from elapsed time.</p>
<p>Cost not publicly verified (${missingCost.length}): ${nameList(missingCost)}.</p>
<p>No direct source link yet (${missingSources.length}): ${nameList(missingSources)}.</p>`,
  )
}
