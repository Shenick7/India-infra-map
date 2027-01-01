/**
 * "Khula data · Open data" (/open-data): every list on Bharat Build as a free CSV file, written at
 * build time from the same data modules the pages use. Nothing here is typed in by hand: each
 * row comes from src/data (and the verification records through recordFor), so a file can never
 * say something the site does not.
 *
 * CSV rules: RFC 4180 (comma separated, CRLF line ends, fields with a comma, quote or line break
 * wrapped in double quotes, quotes doubled), UTF-8 with a byte order mark so spreadsheet apps read
 * ₹ and Indian-language names correctly, a header row and a fixed column order. A text cell that
 * starts with = + - @ (or a tab or carriage return) gets a leading single quote so a spreadsheet
 * cannot run it as a formula. Numbers are written as plain numbers.
 */
import {
  BUDGET_2027,
  BUDGET_COLUMNS,
  BUDGET_DOCS,
  BUDGET_LINES,
  GOV_TOTALS,
  MINISTRIES,
  SECTOR_LABEL,
  type Figures,
} from '../data/budget'
import { CHANGE_LABEL, EDITIONS } from '../data/kyaBadla'
import { METRO_LENGTH, METRO_LENGTH_SOURCE } from '../data/metroLength'
import { METRO_CHECKED, METRO_SYSTEMS, REUSE_LABEL } from '../data/metroSystems'
import { OPENING_DATES } from '../data/openingDates'
import { TRANSIT_FEEDS } from '../data/transitSources'
import { CATEGORY_META, STAGE_LABEL, type Project, type SourceRef } from '../data/types'
import { VB_LAUNCHES, VB_SOURCES, VB_TOTALS } from '../data/vandeBharat'
import { costChange, DATA_AS_OF, delayInfo, formatDate, recordFor, sourceById, timelineEvents } from './insights'
import { editionPath, latestEdition } from './kyaBadla'
import { SITE_URL } from './share'
import { directoryPath, esc, layout } from './staticPages'
import { stopPath, transitCityPath, type LoadedFeed } from './transitPages'

export const openDataPath = '/open-data'
export const openDataReadmePath = '/open-data/README.txt'

export const OPEN_DATA_CREDIT = `Bharat Build — A Shenick Jain Product (${new URL(SITE_URL).host})`

// indiabudget.gov.in asks that its content is not reproduced without its permission, so the
// Budget figures stay on the Budget page (each linked to its document) and out of the bulk files
// until Shenick decides otherwise.
export const INCLUDE_BUDGET_CSV = false
export const CC_BY_URL = 'https://creativecommons.org/licenses/by/4.0/'

export type Cell = string | number | boolean | null | undefined

/** One CSV cell: formula guard on text, then RFC 4180 quoting. */
export function csvCell(value: Cell): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'boolean') return value ? 'yes' : 'no'
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Not a finite number: ${value}`)
    return String(value)
  }
  let text = value
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export const CSV_BOM = '\uFEFF'

/** A whole CSV file: BOM, header row, one line per row, CRLF line ends. */
export function toCsv(columns: string[], rows: Cell[][]): string {
  for (const row of rows) {
    if (row.length !== columns.length) throw new Error(`Row has ${row.length} cells, header has ${columns.length}`)
  }
  return CSV_BOM + [columns, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export interface OpenDataFile {
  /** File name under /open-data/. */
  name: string
  title: string
  /** What one row is, in plain words. */
  holds: string
  columns: string[]
  rows: Cell[][]
  /** Date the facts were last checked against their sources, YYYY-MM-DD. */
  checked: string
  /** Who the facts come from, and any credit their terms ask for. */
  credit: string
}

export function filePath(file: Pick<OpenDataFile, 'name'>): string {
  return `${openDataPath}/${file.name}`
}

const pipe = (values: string[]) => values.join(' | ')
const pageUrl = (path: string) => `${SITE_URL}${path}`

// ---------------------------------------------------------------- projects

function projectsFile(projects: Project[]): OpenDataFile {
  const rows = projects.map((p) => {
    const r = recordFor(p)
    const approved = r.costs.find((c) => c.kind === 'approved')
    const revised = r.costs.filter((c) => c.kind === 'revised').at(-1)
    return [
      p.id,
      p.name,
      CATEGORY_META[p.category].label,
      p.status,
      STAGE_LABEL[r.stage],
      r.authority,
      pipe(p.states),
      pipe(p.keyCities),
      p.lengthKm,
      approved?.crore,
      approved?.note,
      approved?.partialScope,
      sourceById(r, approved?.source)?.url,
      revised?.crore,
      revised?.note,
      revised?.partialScope,
      sourceById(r, revised?.source)?.url,
      r.originalTarget?.text,
      r.originalTarget?.year,
      r.latestTarget?.text,
      r.latestTarget?.year,
      r.lastVerified,
      r.confidence,
      pageUrl(directoryPath(p)),
      pipe(r.sources.map((s) => s.url)),
    ]
  })
  return {
    name: 'projects.csv',
    title: 'Projects',
    holds: 'One row per tracked project: status, stage, authority, where it is, length, approved and revised cost with notes, original and latest stated targets, when it was last checked and how sure we are.',
    columns: [
      'id',
      'name',
      'category',
      'status',
      'stage',
      'authority',
      'states',
      'key_cities',
      'length_km',
      'approved_cost_crore',
      'approved_cost_note',
      'approved_cost_part_of_project_only',
      'approved_cost_source_url',
      'revised_cost_crore',
      'revised_cost_note',
      'revised_cost_part_of_project_only',
      'revised_cost_source_url',
      'original_target',
      'original_target_year',
      'latest_target',
      'latest_target_year',
      'last_verified',
      'confidence',
      'page_url',
      'source_urls',
    ],
    rows,
    checked: DATA_AS_OF,
    credit: 'Each row lists its own sources (source_urls). Costs and targets link to the source that states them.',
  }
}

function sourcesFile(projects: Project[]): OpenDataFile {
  const rows = projects.flatMap((p) =>
    recordFor(p).sources.map((s: SourceRef) => [p.id, s.label, s.publisher, s.published, s.url, s.official]),
  )
  return {
    name: 'project-sources.csv',
    title: 'Project sources',
    holds: 'One row per source behind a project: what it is, who published it, when, its link, and whether it is an official (government, agency or lender) publication.',
    columns: ['project_id', 'source_label', 'publisher', 'published', 'url', 'official'],
    rows,
    checked: DATA_AS_OF,
    credit: 'The publishers named in each row.',
  }
}

function timelineFile(projects: Project[]): OpenDataFile {
  const { actual, targets } = timelineEvents(projects)
  const rows = [...actual, ...targets]
    .sort((a, b) => a.milestone.date.localeCompare(b.milestone.date) || a.project.id.localeCompare(b.project.id) || a.milestone.kind.localeCompare(b.milestone.kind))
    .map((e) => [e.milestone.date, e.milestone.kind === 'actual' ? 'happened' : 'stated target', e.project.id, e.project.name, e.milestone.label, e.source?.publisher, e.source?.url])
  return {
    name: 'timeline.csv',
    title: 'Timeline',
    holds: 'One row per dated milestone: things that happened (approvals, openings) and stated targets, kept apart by the kind column. A target is not a promise.',
    columns: ['date', 'kind', 'project_id', 'project_name', 'milestone', 'source_publisher', 'source_url'],
    rows,
    checked: DATA_AS_OF,
    credit: 'The publisher named in each row.',
  }
}

function delaysFile(projects: Project[]): OpenDataFile {
  const rows = projects.flatMap((p) => {
    const d = delayInfo(recordFor(p))
    if (!d) return []
    return [[p.id, p.name, d.originalText, d.originalYear, d.originalSource?.url, d.latestText, d.latestYear, d.latestSource?.url, d.slipYears, d.reason?.text, d.reason?.source?.url]]
  })
  return {
    name: 'delays.csv',
    title: 'Delays',
    holds: 'One row per project whose latest stated target is later than its first stated target, both sourced. years_later is the latest target year minus the original one.',
    columns: ['project_id', 'project_name', 'original_target', 'original_year', 'original_source_url', 'latest_target', 'latest_year', 'latest_source_url', 'years_later', 'stated_reason', 'reason_source_url'],
    rows,
    checked: DATA_AS_OF,
    credit: 'The sources linked in each row.',
  }
}

function costChangesFile(projects: Project[]): OpenDataFile {
  const rows = projects.flatMap((p) => {
    const r = recordFor(p)
    const c = costChange(r)
    if (!c) return []
    return [[p.id, p.name, c.from.crore, c.from.note, sourceById(r, c.from.source)?.url, c.to.crore, c.to.note, sourceById(r, c.to.source)?.url, c.changeCrore, c.changePct]]
  })
  return {
    name: 'cost-changes.csv',
    title: 'Cost changes',
    holds: 'One row per project with both a sourced approved cost and a sourced revised cost. The change columns are simple arithmetic on those two figures.',
    columns: ['project_id', 'project_name', 'approved_crore', 'approved_note', 'approved_source_url', 'revised_crore', 'revised_note', 'revised_source_url', 'change_crore', 'change_pct'],
    rows,
    checked: DATA_AS_OF,
    credit: 'The sources linked in each row.',
  }
}

function openingDatesFile(projects: Project[]): OpenDataFile {
  const byId = new Map(projects.map((p) => [p.id, p]))
  const rows = OPENING_DATES.flatMap((d) => {
    const p = byId.get(d.projectId)
    if (!p) return []
    const s = sourceById(recordFor(p), d.source)
    if (!s?.official) return []
    return [[p.id, p.name, d.what, d.stated, d.deadline, d.precision, s.publisher, s.published, s.url, pageUrl(directoryPath(p))]]
  }).sort((a, b) => String(a[4]).localeCompare(String(b[4])) || String(a[0]).localeCompare(String(b[0])))
  return {
    name: 'opening-dates.csv',
    title: 'Official opening dates',
    holds: 'One row per opening date stated by an official source, as used by the countdown page. last_day_allowed is the last day the stated date allows ("by 2027" is 2027-12-31).',
    columns: ['project_id', 'project_name', 'what', 'stated', 'last_day_allowed', 'precision', 'source_publisher', 'source_published', 'source_url', 'page_url'],
    rows,
    checked: DATA_AS_OF,
    credit: 'The official source linked in each row.',
  }
}

// ---------------------------------------------------------------- transit and trains

function metroSystemsFile(): OpenDataFile {
  const rows = METRO_SYSTEMS.map((m) => [
    m.id,
    m.cityName,
    m.state,
    m.system,
    m.kind === 'rapid-rail' ? 'Rapid rail (RRTS)' : 'Metro',
    m.operator,
    m.website || undefined,
    m.timingsPage,
    REUSE_LABEL[m.reuse],
    m.termsUrl,
    m.lines.length,
    pageUrl(transitCityPath(m.city)),
  ])
  return {
    name: 'metro-systems.csv',
    title: 'Metro systems running today',
    holds: 'One row per metro system (and Namo Bharat): city, operator, the operator’s own website and timings page, what its website terms say about reuse, and how many lines Bharat Build lists for it.',
    columns: ['id', 'city', 'state', 'system', 'kind', 'operator', 'website', 'timings_page', 'operator_reuse_terms', 'terms_url', 'lines_listed', 'page_url'],
    rows,
    checked: METRO_CHECKED,
    credit: 'Operators’ own websites, linked in each row. Line and station details are not in this file, because most operators’ terms do not allow them to be copied.',
  }
}

function metroLengthFile(): OpenDataFile {
  const rows = METRO_LENGTH.map((m) => [m.id, m.name, pipe(m.states), m.km, m.kind === 'rapid-rail' ? 'Rapid rail (RRTS)' : 'Metro', METRO_LENGTH_SOURCE.published, METRO_LENGTH_SOURCE.url])
  return {
    name: 'metro-length.csv',
    title: 'Metro length running, city by city',
    holds: 'One row per city or region as the Union Government groups it: operational metro length in km, as printed. Delhi and its NCR cities come as one figure in the source.',
    columns: ['id', 'city_or_region', 'states', 'operational_km', 'kind', 'as_on', 'source_url'],
    rows,
    checked: METRO_LENGTH_SOURCE.published,
    credit: `${METRO_LENGTH_SOURCE.publisher}, “${METRO_LENGTH_SOURCE.title}”.`,
  }
}

function vandeBharatFile(): OpenDataFile {
  const rows = VB_LAUNCHES.flatMap((l) => {
    const s = VB_SOURCES[l.source]
    return l.routes.map((route) => [l.date, l.what, route, s?.publisher, s?.title, s?.date, s?.url])
  })
  return {
    name: 'vande-bharat-launches.csv',
    title: 'Vande Bharat launches',
    holds: 'One row per route in each Vande Bharat launch read in an official release, routes named exactly as the release names them.',
    columns: ['date', 'event', 'route', 'source_publisher', 'source_title', 'source_date', 'source_url'],
    rows,
    checked: VB_TOTALS.asOn,
    credit: 'The official release linked in each row (PIB and Lok Sabha).',
  }
}

function kochiStopsFile(feed: LoadedFeed): OpenDataFile {
  const rows = feed.data.stops.map((s) => [s.id, s.name, s.names?.ml, s.names?.hi, s.lat, s.lon, s.wheelchair, pageUrl(stopPath(feed.source.id, s))])
  return {
    name: 'kochi-metro-stops.csv',
    title: 'Kochi Metro stations',
    holds: 'One row per stop in Kochi Metro Rail Limited’s open data file: id, name in English, Malayalam and Hindi where given, location, and wheelchair boarding as coded in the file (1 = possible).',
    columns: ['stop_id', 'name', 'name_ml', 'name_hi', 'lat', 'lon', 'wheelchair_boarding', 'page_url'],
    rows,
    checked: feed.data.source.fetchedAt.slice(0, 10),
    credit: `${feed.source.attribution}. Source: ${feed.source.officialPage}, terms: ${feed.source.termsUrl}.`,
  }
}

// ---------------------------------------------------------------- weekly changes and Budget

function kyaBadlaFile(): OpenDataFile {
  const rows = EDITIONS.flatMap((e) =>
    e.items.map((i) => [
      e.from,
      e.to,
      e.checkedOn,
      CHANGE_LABEL[i.kind].en,
      i.title,
      i.summary,
      i.eventDate,
      i.where,
      i.projectId,
      i.source.publisher,
      i.source.title,
      i.source.published,
      i.source.url,
      pageUrl(editionPath(e)),
    ]),
  )
  return {
    name: 'kya-badla.csv',
    title: 'Kya badla: weekly changes',
    holds: 'One row per change in each weekly edition: what changed, in Bharat Build’s own words with the figures as the release states them, the event date when the release gives one, and the official release.',
    columns: ['edition_from', 'edition_to', 'checked_on', 'kind', 'title', 'summary', 'event_date', 'where', 'project_id', 'release_publisher', 'release_title', 'release_published', 'release_url', 'page_url'],
    rows,
    checked: latestEdition().checkedOn,
    credit: 'The official release linked in each row.',
  }
}

function budgetFile(): OpenDataFile {
  const docs = new Map(BUDGET_DOCS.map((d) => [d.id, d]))
  const rows: Cell[][] = []
  const add = (group: string, sector: string, id: string, name: string, demand: number | undefined, values: Figures, docId: string) => {
    const doc = docs.get(docId)
    if (!doc) throw new Error(`Unknown budget document ${docId}`)
    for (const c of BUDGET_COLUMNS) {
      const v = values[c.key]
      if (v === undefined) continue
      rows.push([group, sector, id, name, demand, c.long, v, doc.title, doc.url])
    }
  }
  for (const t of GOV_TOTALS) add('Whole government', '', t.id, t.label, undefined, t.values, t.doc)
  for (const m of MINISTRIES) {
    add('Ministry, total (net)', SECTOR_LABEL[m.sector].en, m.id, m.name, m.demand, m.total, m.doc)
    add('Ministry, of which capital (net)', SECTOR_LABEL[m.sector].en, m.id, m.name, m.demand, m.capital, m.doc)
  }
  for (const l of BUDGET_LINES) add('Named line', SECTOR_LABEL[l.sector].en, l.id, l.name, undefined, l.values, l.doc)
  return {
    name: 'budget.csv',
    title: 'Union Budget figures for infrastructure',
    holds: `One row per figure: a whole-government total, a ministry (total or capital) or a named line, for one Budget column (actual, Budget Estimate or Revised Estimate), in ₹ crore as printed, with the document it is printed in. The Budget ${BUDGET_2027.year} column is added on Budget day.`,
    columns: ['group', 'sector', 'row_id', 'name', 'demand_no', 'budget_column', 'crore', 'document', 'document_url'],
    rows,
    checked: BUDGET_2027.checkedOn,
    credit: 'Union Budget documents, Ministry of Finance, Government of India (indiabudget.gov.in), cited figure by figure.',
  }
}

/** Every file, in the order the page lists them. Kochi stops only when its open file is loaded. */
export function openDataFiles(projects: Project[], feeds: LoadedFeed[] = []): OpenDataFile[] {
  const kochi = feeds.find((f) => f.source.id === 'kochi-metro')
  return [
    projectsFile(projects),
    sourcesFile(projects),
    timelineFile(projects),
    delaysFile(projects),
    costChangesFile(projects),
    openingDatesFile(projects),
    metroLengthFile(),
    metroSystemsFile(),
    vandeBharatFile(),
    kyaBadlaFile(),
    ...(INCLUDE_BUDGET_CSV ? [budgetFile()] : []),
    ...(kochi ? [kochiStopsFile(kochi)] : []),
  ]
}

export function fileCsv(file: OpenDataFile): string {
  return toCsv(file.columns, file.rows)
}

// ---------------------------------------------------------------- page and README

function citation(file?: OpenDataFile): string {
  const what = file ? `${file.title} (${file.name})` : 'Open data'
  const checked = file ? `, last checked ${formatDate(file.checked)}` : ''
  return `Bharat Build — A Shenick Jain Product. ${what}${checked}. ${SITE_URL}${openDataPath}. Licensed under CC BY 4.0.`
}

const TERMS_NOTES = [
  'Every row keeps its original source link. The original publishers’ terms still apply to their own material; the CC BY 4.0 licence covers only Bharat Build’s compilation, columns and own wording.',
  INCLUDE_BUDGET_CSV
    ? 'Budget figures cite the Union Budget documents on indiabudget.gov.in (Ministry of Finance), figure by figure. That site asks to be acknowledged and that its content is not reproduced without its permission; the documents themselves are not copied here.'
    : 'Union Budget figures are not in these files: indiabudget.gov.in (Ministry of Finance) asks that its content is not reproduced without its permission. They are on the Budget page, each linked to the document it is printed in.',
  ...TRANSIT_FEEDS.filter((f) => f.id === 'kochi-metro').map((f) => `Kochi Metro stations: ${f.attribution}, under its open data terms (${f.termsUrl}).`),
  'Metro systems: most operators’ website terms do not allow their content to be copied, so that file holds only names, links and Bharat Build’s notes.',
  'Some project facts come from news or trade reports where no official figure was found. project-sources.csv marks each source official yes or no, and projects.csv gives each project a confidence level.',
  'Empty cell = not published or not verified by an official source. Nothing is filled in or estimated. Targets are what a source stated, not promises.',
]

function fileSection(file: OpenDataFile): string {
  return `<article class="od-file" id="${esc(file.name.replace(/\.csv$/, ''))}">
      <h3>${esc(file.title)} <code>${esc(file.name)}</code></h3>
      <p>${esc(file.holds)}</p>
      <dl class="od-meta">
        <div><dt>Rows</dt><dd>${file.rows.length.toLocaleString('en-IN')}</dd></div>
        <div><dt>Last checked</dt><dd>${esc(formatDate(file.checked))}</dd></div>
        <div><dt>Credit</dt><dd>${esc(file.credit)}</dd></div>
      </dl>
      <p class="od-cols"><b>Columns:</b> ${file.columns.map((c) => `<code>${esc(c)}</code>`).join(' ')}</p>
      <p><a class="od-dl" href="${esc(filePath(file))}" download>Download ${esc(file.name)}</a></p>
    </article>`
}

export function openDataBody(files: OpenDataFile[]): string {
  const kochi = files.some((f) => f.name === 'kochi-metro-stops.csv')
  return `<section class="intro od-hero">
      <p class="stamp"><span lang="hi">Khula data</span> · Open data</p>
      <h1>Every list on Bharat Build, free to download</h1>
      <p>${files.length} CSV files, made from the same data as the pages, each row with its original source link. Use them for study, reporting or your own maps, and link back.</p>
      <div class="kpis od-kpis"><div><b>${files.length}</b><span>files</span></div><div><b>${files
        .reduce((n, f) => n + f.rows.length, 0)
        .toLocaleString('en-IN')}</b><span>rows in all</span></div><div><b>CC BY 4.0</b><span>free to reuse with credit</span></div></div>
      <p class="muted">CSV, UTF-8, comma separated, first row is the header. Opens in Excel, Google Sheets or LibreOffice. A text cell that begins with = + - or @ starts with a ' so a spreadsheet does not treat it as a formula. Also: <a href="${openDataReadmePath}">README.txt</a>.</p>
    </section>
    <section aria-labelledby="h-files"><h2 id="h-files">The files</h2>
      ${files.map(fileSection).join('')}
    </section>
    <section class="credits" aria-labelledby="h-licence"><h2 id="h-licence">Licence and credit</h2>
      <p>Bharat Build’s own compilation is free to reuse, change and share, also commercially, under the <a href="${CC_BY_URL}" rel="noopener license" target="_blank">Creative Commons Attribution 4.0 International licence (CC BY 4.0)</a>. Please credit: <b>${esc(OPEN_DATA_CREDIT)}</b>.</p>
      <ul class="plain">${TERMS_NOTES.filter((t) => kochi || !t.startsWith('Kochi')).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <h3>Suggested citation</h3>
      <p class="od-cite">${esc(citation())}</p>
      <p class="muted">For one file, name it and its last-checked date, for example: ${esc(citation(files[0]))}</p>
      <p>Spotted a mistake? <a href="https://github.com/Shenick7/India-infra-map/issues/new?title=Open%20data%20correction" rel="noopener" target="_blank">Report a correction</a>. <a href="/data">How the data is checked</a>.</p>
    </section>`
}

export function openDataPage(files: OpenDataFile[]): string {
  return layout({
    meta: {
      path: openDataPath,
      title: 'Open data: every Bharat Build list as a free CSV | Bharat Build',
      description:
        'Download India’s infrastructure projects, sources, timeline, delays, cost changes, metro, Vande Bharat and weekly changes as CSV, free under CC BY 4.0, each row with its official source.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build open data',
    },
    active: openDataPath,
    body: openDataBody(files),
  })
}

/** Plain-text README shipped beside the files. */
export function openDataReadme(files: OpenDataFile[]): string {
  const lines = [
    'Bharat Build open data',
    'A Shenick Jain Product',
    `${SITE_URL}${openDataPath}`,
    '',
    'Licence: Bharat Build’s own compilation is free to reuse under Creative Commons Attribution 4.0 (CC BY 4.0),',
    CC_BY_URL,
    `Credit: ${OPEN_DATA_CREDIT}`,
    '',
    ...TERMS_NOTES.filter((t) => files.some((f) => f.name === 'kochi-metro-stops.csv') || !t.startsWith('Kochi')).map((t) => `- ${t}`),
    '',
    `Suggested citation: ${citation()}`,
    '',
    'Format: CSV (RFC 4180), UTF-8 with byte order mark, CRLF line ends, header row. Text cells starting with = + - @ are prefixed with a single quote.',
    '',
    'Files',
    '-----',
  ]
  for (const f of files) {
    lines.push('', `${f.name} — ${f.title}`, f.holds, `Rows: ${f.rows.length}`, `Last checked: ${f.checked}`, `Columns: ${f.columns.join(', ')}`, `Credit: ${f.credit}`)
  }
  return lines.join('\r\n') + '\r\n'
}

export const OPEN_DATA_CSS = `
.od-hero{border-left:4px solid var(--accent);padding-left:14px}
.od-kpis{margin:12px 0}.od-kpis b{font-size:24px}
.od-file{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin:12px 0}
.od-file h3{margin:0 0 6px;display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}
.od-file h3 code{font-size:13px;color:var(--muted)}
.od-meta{display:flex;flex-wrap:wrap;gap:6px 22px;margin:8px 0}.od-meta div{min-width:0}
.od-meta dt{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}.od-meta dd{margin:0}
.od-cols{font-size:13px;line-height:1.9}.od-cols code{border:1px solid var(--line);border-radius:6px;padding:0 5px;white-space:nowrap}
.od-dl{display:inline-block;border:1px solid var(--accent);border-radius:999px;padding:6px 14px;font-weight:600;text-decoration:none}
.od-cite{background:var(--panel);border:1px dashed var(--line);border-radius:8px;padding:10px 12px}
`
