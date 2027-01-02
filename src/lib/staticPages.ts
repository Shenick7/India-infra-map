/**
 * Plain HTML pages written at build time: a project directory, one page per project, state
 * dashboards, a timeline, an accountability view and a data page. They need no JavaScript to
 * read, so they work for crawlers, screen readers, slow phones and when the map cannot load.
 * A small shared script (STATIC_JS) adds filters, the travel calculator and "near me".
 */
import { CITIES } from '../data/cities'
import type { City } from '../data/types'
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  STAGE_LABEL,
  STATUS_ORDER,
  type Category,
  type Project,
  type ProjectRecord,
  type SourceRef,
  type Status,
} from '../data/types'
import { hasTimeComparison } from './filters'
import {
  CONFIDENCE_LABEL,
  DATA_AS_OF,
  NOT_VERIFIED,
  TIME_BASIS_LABEL,
  allStateStats,
  completeness,
  costChange,
  delayInfo,
  eventsPerYear,
  formatCrore,
  formatDate,
  recordFor,
  slugify,
  sourceById,
  stateStats,
  targetPassed,
  timelineEvents,
  type StateStats,
  type TimelineEvent,
} from './insights'
import { escapeAttr, renderHead, type PageMeta } from './pages'
import { SITE_URL, projectPath, sizeLabel, typeLabel } from './share'
import { REPO_URL } from './text'
import { TRANSIT_FEEDS, TRANSIT_GAPS } from '../data/transitSources'
import { projectCountdownSection } from './openingCountdown'
import { LANG_NAME, LANG_TAG, SIGNATURE, TRANSLATED_LANGS, TRANSLATED_NAV, splitLangPath, t, translatedPath, type Lang } from './i18n'
import { followButton } from './follow'
import { sisterFooter, sisterSection } from './sisterLinks'

export const esc = escapeAttr

/** The two sides of Bharat Build: today (transit) and tomorrow (projects). */
export function sideTabs(active: 'transit' | 'projects'): string {
  return `<nav class="side-tabs" aria-label="Today and tomorrow"><a href="/transit"${
    active === 'transit' ? ' aria-current="page"' : ''
  }>Aaj · running today</a><a href="/projects"${active === 'projects' ? ' aria-current="page"' : ''}>Kal · being built</a></nav>`
}

/** Transit city pages for the cities a project names, so the future links back to the present. */
function todayLinks(project: Project): string {
  const cities = new Map<string, string>()
  for (const c of [...TRANSIT_FEEDS.map((f) => ({ id: f.city, name: f.cityName })), ...TRANSIT_GAPS.map((g) => ({ id: g.city, name: g.cityName }))]) {
    if (c.id === 'india') continue
    const short = c.name.replace(/ NCR$/, '').replace(/ and other metro cities$/, '')
    if (project.keyCities.some((k) => k.toLowerCase() === short.toLowerCase())) cities.set(c.id, short)
  }
  if (cities.size === 0) return ''
  return `<section class="today-link"><p class="stamp">Aaj · running today</p><p>See what already runs today in ${[...cities.entries()]
    .map(([id, name]) => `<a href="/transit/${id}">${esc(name)}</a>`)
    .join(', ')}: official lines, stations and timetables where the operator publishes them.</p></section>`
}

export function directoryPath(project: Pick<Project, 'id'>): string {
  return `/projects/${project.id}`
}

export function statePath(state: string): string {
  return `/states/${slugify(state)}`
}

export const NAV: Array<[string, string]> = [
  ['/', 'Map'],
  ['/projects', 'Projects'],
  ['/near-me', 'Near me'],
  ['/transit', 'Transit'],
  ['/highways', 'Highways'],
  ['/compare', 'Compare'],
  ['/pincode', 'Pin code'],
  ['/kya-badla', 'Kya badla'],
  ['/vande-bharat', 'Trains'],
  ['/airports', 'Airports'],
  ['/budget', 'Budget'],
  ['/states', 'States'],
  ['/leaderboard', 'Leaderboard'],
  ['/timeline', 'Timeline'],
  ['/countdown', 'Countdown'],
  ['/accountability', 'Delays & costs'],
  ['/quiz', 'Quiz'],
  ['/embed', 'Embed'],
  ['/data', 'Data & sources'],
  ['/search', 'Search'],
]

function statusClass(status: Status): string {
  return `st st-${status.replace(/\s+/g, '-').toLowerCase()}`
}

/** Status shown as a shape plus words, never by colour alone. */
export function statusBadge(status: Status): string {
  return `<span class="${statusClass(status)}"><i aria-hidden="true"></i>${esc(status)}</span>`
}

function categoryBadge(category: Category): string {
  const meta = CATEGORY_META[category]
  return `<span class="cat" style="--c:${meta.color}"><i aria-hidden="true"></i>${esc(meta.label)}</span>`
}

function confidenceBadge(record: ProjectRecord): string {
  return `<span class="conf conf-${record.confidence}" title="${esc(CONFIDENCE_LABEL[record.confidence])}">${esc(
    record.confidence[0].toUpperCase() + record.confidence.slice(1),
  )} confidence</span>`
}

function sourceLink(source: SourceRef | undefined): string {
  if (!source) return ''
  return `<a class="src" href="${esc(source.url)}" rel="noopener" target="_blank">${esc(source.publisher)}, ${esc(
    formatDate(source.published),
  )}</a>`
}

function nv(): string {
  return `<span class="nv">${NOT_VERIFIED}</span>`
}

interface LayoutOptions {
  meta: PageMeta
  active: string
  body: string
  /** Extra JSON for the shared script, embedded as application/json. */
  data?: unknown
  /** Page language; translated pages live under /hi/... (see i18n.ts). */
  lang?: Lang
}

/** hreflang links between an English page and its translations, where they exist. */
function alternateLinks(enPath: string): string {
  const others = TRANSLATED_LANGS.map((l) => [l, translatedPath(enPath, l)] as const).filter(([, path]) => path)
  if (others.length === 0) return ''
  const link = (tag: string, path: string) => `<link rel="alternate" hreflang="${tag}" href="${SITE_URL}${path === '/' ? '/' : path}" />`
  return [link(LANG_TAG.en, enPath), ...others.map(([l, path]) => link(LANG_TAG[l], path!)), link('x-default', enPath)].join('\n    ')
}

/** Header link to the same page in the other language (the Hindi hub where a page has no translation yet). */
function langSwitch(lang: Lang, enPath: string): string {
  if (lang !== 'en') return `<a class="lang-switch" href="${enPath}" hreflang="en" lang="en">${LANG_NAME.en}</a>`
  return TRANSLATED_LANGS.map(
    (l) => `<a class="lang-switch" href="${translatedPath(enPath, l) ?? `/${l}`}" hreflang="${LANG_TAG[l]}" lang="${LANG_TAG[l]}">${LANG_NAME[l]}</a>`,
  ).join('')
}

export function layout({ meta, active, body, data, lang = 'en' }: LayoutOptions): string {
  const { enPath } = splitLangPath(meta.path)
  const navItems: Array<[string, string]> =
    lang === 'en'
      ? NAV
      : TRANSLATED_NAV.map(([href, label]) => [translatedPath(href, lang) ?? href, label[lang]])
  const nav = navItems.map(
    ([href, label]) =>
      `<a href="${href}"${href === active ? ' aria-current="page"' : ''}>${esc(label)}</a>`,
  ).join('')
  const note =
    lang === 'en'
      ? ''
      : `<p class="i18n-note" role="note">${t('notCheckedNote', lang)} ${t('notCheckedMore', lang)} <a href="${enPath}" hreflang="en" lang="en">${t('englishPage', lang)}</a></p>`
  const footer =
    lang === 'en'
      ? `<p class="motto"><b>Aaj aur kal, ek jagah.</b> What runs today and what is being built, in one place.</p>
      <p>Bharat Build — A Shenick Jain Product. Facts checked against linked sources on ${esc(formatDate(DATA_AS_OF))}. Targets are not guarantees; map lines are indicative.</p>
      <p><a href="/app">Install the app</a> · <a href="/data">How the data is checked</a> · <a href="/open-data">Open data (CSV)</a> · <a href="/follow">Projects you follow</a> · <a href="${REPO_URL}/issues/new" rel="noopener" target="_blank">Report a correction</a></p>
      ${sisterFooter()}`
      : `<p class="motto"><b lang="hi-Latn">Aaj aur kal, ek jagah.</b> ${t('mottoLine', lang)}</p>
      <p><span lang="en">Bharat Build — ${SIGNATURE}</span>. ${t('footChecked', lang)} ${esc(formatDate(DATA_AS_OF))}। ${t('footTargets', lang)}</p>
      <p><a href="${translatedPath('/data', lang)}">${t('footHow', lang)}</a> · <a href="${REPO_URL}/issues/new" rel="noopener" target="_blank">${t('footReport', lang)}</a></p>`
  const json = data
    ? `<script type="application/json" id="bb-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
    : ''
  return `<!doctype html>
<html lang="${LANG_TAG[lang]}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#07090d" media="(prefers-color-scheme: dark)" />
    <meta name="theme-color" content="#f7f8fa" media="(prefers-color-scheme: light)" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="stylesheet" href="/static.css" />
    ${renderHead(meta)}
    ${alternateLinks(enPath)}
  </head>
  <body>
    <a class="skip" href="#main">${t('skip', lang)}</a>
    <header class="site-head">
      <a class="brand" href="/"><span class="mark" aria-hidden="true"></span><span><b>Bharat Build</b><small>A Shenick Jain Product</small></span></a>
      <nav aria-label="Main">${nav}${langSwitch(lang, enPath)}</nav>${
        active === '/search' || lang !== 'en'
          ? ''
          : `
      <form class="head-search" role="search" action="/search" method="get"><label class="sr-only" for="head-q">Search Bharat Build</label><input type="search" id="head-q" name="q" placeholder="Search everything" autocomplete="off" /></form>`
      }
    </header>
    <main id="main">${note}${body}</main>
    <footer class="site-foot">
      ${footer}
    </footer>
    ${json}
    <script src="/static.js" defer></script>
  </body>
</html>
`
}

function openingCell(project: Project): string {
  return esc(project.expectedOpening)
}

function costCell(project: Project, record: ProjectRecord): string {
  if (project.estimatedCostCrore !== null) return esc(formatCrore(project.estimatedCostCrore))
  if (record.costs.some((cost) => cost.partialScope)) return '<span class="nv">Only part-project figures; see project page</span>'
  return nv()
}

// ---------------------------------------------------------------- directory

export function directoryPage(projects: Project[]): string {
  const states = [...new Set(projects.flatMap((p) => p.states))].sort((a, b) => a.localeCompare(b))
  const rows = projects
    .map((project) => {
      const record = recordFor(project)
      return `<li class="card" data-cat="${project.category}" data-status="${esc(project.status)}" data-states="${esc(
        project.states.join('|'),
      )}" data-id="${project.id}" data-text="${esc(
        [project.name, project.shortName, ...project.keyCities, ...project.states, record.authority].join(' ').toLowerCase(),
      )}">
        <h2><a href="${directoryPath(project)}">${esc(project.name)}</a></h2>
        <p class="badges">${categoryBadge(project.category)} ${statusBadge(project.status)} ${confidenceBadge(record)}</p>
        <dl class="mini">
          <div><dt>Opening</dt><dd>${openingCell(project)}</dd></div>
          <div><dt>Size</dt><dd>${project.lengthKm !== undefined || project.capacity ? esc(sizeLabel(project)) : nv()}</dd></div>
          <div><dt>Cost</dt><dd>${costCell(project, record)}</dd></div>
          <div><dt>States</dt><dd>${esc(project.states.join(', '))}</dd></div>
        </dl>
        <p class="near" hidden></p>
      </li>`
    })
    .join('\n')
  const geo = projects.map((p) => ({ id: p.id, lines: p.segments ?? [p.waypoints] }))
  const body = `
    ${sideTabs('projects')}
    <section class="intro">
      <h1>India infrastructure project directory</h1>
      <p>${projects.length} major expressways, bullet train and rail corridors, metro lines, airports, bridges and ports. Each project lists its status, implementing authority, costs and targets only where a linked source states them, and when it was last checked.</p>
      <p class="muted">Statuses: ${STATUS_ORDER.map(statusBadge).join(' ')}</p>
    </section>
    <form class="filters" id="dir-filters" role="search" aria-label="Filter projects">
      <label>Search <input type="search" name="q" placeholder="Project, city or state" autocomplete="off" /></label>
      <label>Category <select name="cat"><option value="">All</option>${CATEGORY_ORDER.map(
        (c) => `<option value="${c}">${esc(CATEGORY_META[c].label)}</option>`,
      ).join('')}</select></label>
      <label>Status <select name="status"><option value="">All</option>${STATUS_ORDER.map(
        (s) => `<option>${esc(s)}</option>`,
      ).join('')}</select></label>
      <label>State <select name="state"><option value="">All</option>${states
        .map((s) => `<option>${esc(s)}</option>`)
        .join('')}</select></label>
      <label>Near a city <select name="city"><option value="">Any</option>${CITIES.map(
        (c) => `<option value="${c.lat},${c.lng}">${esc(c.name)}</option>`,
      ).join('')}</select></label>
      <button type="button" id="near-me" class="btn">Use my location</button>
      <p class="hint">Your location is used only in this browser to measure straight-line distance to each project’s indicative line. It is never sent or stored. For a PIN code, a radius and a shareable list, open <a href="/near-me">Projects near me</a>.</p>
    </form>
    <p id="dir-count" class="count" aria-live="polite">${projects.length} projects</p>
    <ul class="cards" id="dir-list">${rows}</ul>
    <p id="dir-empty" class="empty" hidden>No projects match these filters.</p>`
  return layout({
    meta: {
      path: '/projects',
      title: 'India infrastructure projects: status, costs and sources | Bharat Build',
      description: `Directory of ${projects.length} major Indian infrastructure projects with verified status, implementing authority, costs, targets and source links.`,
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build project directory',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Bharat Build project directory',
        url: `${SITE_URL}/projects`,
        itemListElement: projects.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.name,
          url: `${SITE_URL}${directoryPath(p)}`,
        })),
      },
    },
    active: '/projects',
    body,
    data: { geo },
  })
}

// ---------------------------------------------------------------- project page

function timelineList(project: Project, record: ProjectRecord): string {
  if (record.milestones.length === 0) return `<p>${nv()}: no dated milestones were found in the linked sources.</p>`
  const items = [...record.milestones]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m) => {
      const source = sourceById(record, m.source)
      const past = m.kind === 'target' && Number(m.date.slice(0, 4)) < Number(DATA_AS_OF.slice(0, 4))
      return `<li class="tl tl-${m.kind}"><span class="tl-date">${esc(formatDate(m.date))}</span>
        <span class="tl-kind">${m.kind === 'actual' ? 'Happened' : past ? 'Stated target (date passed)' : 'Stated target'}</span>
        <span class="tl-label">${esc(m.label)}</span> ${sourceLink(source)}</li>`
    })
    .join('')
  return `<ol class="timeline" aria-label="Milestones for ${esc(project.name)}">${items}</ol>`
}

function calculator(project: Project, record: ProjectRecord): string {
  const timed = hasTimeComparison(project)
  const basis = TIME_BASIS_LABEL[record.travelTime.basis]
  const source = sourceById(record, record.travelTime.source)
  const before = timed ? project.travelTimeBeforeHours! : ''
  const after = timed ? project.travelTimeAfterHours! : ''
  const proposed = project.status === 'Planned' || project.status === 'Under Construction'
  const prefill = timed
    ? `<p class="basis">Prefilled journey times: <b>${esc(basis)}</b>${source ? ` (${sourceLink(source)})` : ''}. ${esc(
        record.travelTime.note ?? '',
      )}</p>
       <p class="muted">${esc(project.travelTimeBefore ?? '')} → ${esc(project.travelTimeAfter ?? '')}</p>`
    : `<p class="basis">No journey-time comparison is published for this project. Enter your own times to try the calculator.</p>`
  return `<section class="calc" aria-labelledby="calc-h">
    <h2 id="calc-h">Before-and-after travel calculator</h2>
    ${proposed ? `<p class="warn">This project is not open yet. Results show what a trip could save once it opens, not today.</p>` : ''}
    ${prefill}
    <form class="calc-form" data-calc>
      <fieldset><legend>Journey time (hours)</legend>
        <label>Today <input name="before" type="number" min="0" step="0.05" inputmode="decimal" value="${before}" /></label>
        <label>With the project <input name="after" type="number" min="0" step="0.05" inputmode="decimal" value="${after}" /></label>
        <label>One-way trips a month <input name="trips" type="number" min="0" step="1" inputmode="numeric" value="4" /></label>
      </fieldset>
      <fieldset><legend>Optional fuel estimate (your numbers)</legend>
        <label>Distance today (km) <input name="beforeKm" type="number" min="0" step="1" inputmode="decimal" /></label>
        <label>Distance with project (km) <input name="afterKm" type="number" min="0" step="1" inputmode="decimal" /></label>
        <label>Vehicle mileage (km per litre) <input name="kmpl" type="number" min="0" step="0.1" inputmode="decimal" /></label>
        <label>Fuel price (₹ per litre) <input name="price" type="number" min="0" step="0.5" inputmode="decimal" /></label>
      </fieldset>
      <output class="calc-out" aria-live="polite">Enter times to see the saving.</output>
      <p class="muted">Your calculation, not an official estimate. Example: 8 hours cut to 5 saves 3 hours a trip; four one-way trips a month save 12 hours a month.</p>
    </form>
  </section>`
}

function costRows(record: ProjectRecord): string {
  const approved = record.costs.filter((c) => c.kind === 'approved')
  const later = record.costs.filter((c) => c.kind !== 'approved')
  const row = (label: string, list: typeof record.costs) =>
    `<div><dt>${label}</dt><dd>${
      list.length
        ? list
            .map((c) => `${esc(formatCrore(c.crore))} <small>${esc(c.note)}</small> ${sourceLink(sourceById(record, c.source))}`)
            .join('<br />')
        : nv()
    }</dd></div>`
  return row('Approved cost', approved) + row('Revised or reported cost', later)
}

export function projectPage(project: Project): string {
  const record = recordFor(project)
  const delay = delayInfo(record)
  const change = costChange(record)
  const passed = targetPassed(record)
  const actualOpening = record.milestones
    .filter((m) => m.kind === 'actual' && project.status === 'Operational')
    .at(-1)
  const target = (t: ProjectRecord['originalTarget']) =>
    t ? `${esc(t.text)} ${sourceLink(sourceById(record, t.source))}` : nv()
  const accountability =
    delay || change || passed
      ? `<section class="acct" aria-labelledby="acct-h"><h2 id="acct-h">Delays and cost changes</h2>
      ${delay ? `<p><b>Target moved by ${delay.slipYears} year${delay.slipYears === 1 ? '' : 's'}:</b> ${esc(delay.originalText)} → ${esc(delay.latestText)}.</p>` : ''}
      ${delay?.reason ? `<p>Documented reason: ${esc(delay.reason.text)} ${sourceLink(delay.reason.source)}</p>` : delay ? `<p class="muted">No reason for the change is documented in the linked sources.</p>` : ''}
      ${passed ? `<p><b>Stated target has passed</b> and the project is not confirmed fully open.</p>` : ''}
      ${change ? `<p><b>Cost ${change.changeCrore >= 0 ? 'up' : 'down'} ${Math.abs(change.changePct)}%:</b> ${esc(formatCrore(change.from.crore))} (${esc(change.from.note)}) → ${esc(formatCrore(change.to.crore))} (${esc(change.to.note)}).</p>` : ''}
      <p class="muted">Changes in dates or costs are shown as documented. They do not by themselves indicate wrongdoing by anyone.</p>
      </section>`
      : ''
  const sources = record.sources
    .map(
      (s) =>
        `<li><a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.label)}</a> — ${esc(s.publisher)}, ${esc(
          formatDate(s.published),
        )}${s.official ? ' <span class="tag">Official</span>' : ''}</li>`,
    )
    .join('')
  const body = `
    ${sideTabs('projects')}
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/projects">Projects</a> › <span>${esc(project.name)}</span></nav>
    <article class="project">
      <header class="p-head">
        <p class="badges">${categoryBadge(project.category)} ${statusBadge(project.status)} ${confidenceBadge(record)}</p>
        <h1>${esc(project.name)}</h1>
        <p class="lede">${esc(typeLabel(project))} · ${esc(STAGE_LABEL[record.stage])} · ${esc(record.authority)}</p>
        <p class="actions"><a class="btn" href="${projectPath(project)}">View on the map</a> <a class="btn ghost" href="#sources">Sources</a> ${followButton(project)}</p>
      </header>
      <section aria-labelledby="facts-h"><h2 id="facts-h">Key facts</h2>
        <dl class="facts">
          <div><dt>Status</dt><dd>${esc(project.status)} (${esc(STAGE_LABEL[record.stage])})</dd></div>
          <div><dt>Implementing authority</dt><dd>${esc(record.authority)}</dd></div>
          <div><dt>${project.lengthKm !== undefined ? 'Length' : 'Size'}</dt><dd>${project.lengthKm !== undefined ? `${project.lengthKm} km` : project.capacity ? esc(project.capacity) : nv()}</dd></div>
          <div><dt>States served</dt><dd>${project.states.map((s) => `<a href="${statePath(s)}">${esc(s)}</a>`).join(', ')}</dd></div>
          <div><dt>Districts served</dt><dd>${nv()}</dd></div>
          <div><dt>Key cities</dt><dd>${esc(project.keyCities.join(', '))}</dd></div>
          ${costRows(record)}
          <div><dt>Original completion target</dt><dd>${target(record.originalTarget)}</dd></div>
          <div><dt>Latest stated target</dt><dd>${target(record.latestTarget)}</dd></div>
          <div><dt>Actual opening</dt><dd>${actualOpening ? `${esc(formatDate(actualOpening.date))}: ${esc(actualOpening.label)} ${sourceLink(sourceById(record, actualOpening.source))}` : project.status === 'Operational' ? nv() : 'Not yet fully open'}</dd></div>
          <div><dt>Completion</dt><dd>${project.completionPct !== null ? `${project.completionPct}%` : `${nv()} (no official percentage is published; Bharat Build never estimates one)`}</dd></div>
          <div><dt>Package-wise progress</dt><dd>${nv()}</dd></div>
          <div><dt>Route geometry</dt><dd>Indicative sketch, not a surveyed alignment</dd></div>
          <div><dt>Last verified</dt><dd>${esc(formatDate(record.lastVerified))}</dd></div>
          <div><dt>Data confidence</dt><dd>${esc(CONFIDENCE_LABEL[record.confidence])}</dd></div>
        </dl>
      </section>
      <section aria-labelledby="hl-h"><h2 id="hl-h">Overview</h2><ul>${project.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
        ${project.stops.length && project.category !== 'airport' ? `<p class="muted">Main stops: ${esc(project.stops.join(' · '))}</p>` : ''}
      </section>
      <section aria-labelledby="tl-h"><h2 id="tl-h">Timeline</h2>${timelineList(project, record)}</section>
      ${projectCountdownSection(project)}
      ${accountability}
      ${calculator(project, record)}
      <section aria-labelledby="lim-h"><h2 id="lim-h">Limitations of this record</h2>
        ${record.limitations.length ? `<ul>${record.limitations.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '<p>None noted beyond the general notes on the data page.</p>'}
      </section>
      ${todayLinks(project)}
      <section id="sources" aria-labelledby="src-h"><h2 id="src-h">Sources</h2><ol class="sources">${sources}</ol>
        <p class="muted">Checked ${esc(formatDate(record.lastVerified))}. <a href="${REPO_URL}/issues/new?title=${encodeURIComponent(`Correction: ${project.name}`)}" rel="noopener" target="_blank">Report a correction with an official source</a>.</p>
      </section>
    </article>`
  const description = `${project.name}: ${project.status}, ${record.authority}. ${project.expectedOpening}. Costs, targets and milestones with sources.`
  return layout({
    meta: {
      path: directoryPath(project),
      title: `${project.name}: status, cost, timeline and sources | Bharat Build`,
      description,
      image: `${SITE_URL}/og/p/${project.id}.png`,
      imageAlt: `${project.name} on Bharat Build`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: project.name,
        url: `${SITE_URL}${directoryPath(project)}`,
        description,
        dateModified: record.lastVerified,
        isPartOf: { '@type': 'WebSite', name: 'Bharat Build', url: SITE_URL },
        citation: record.sources.map((s) => ({ '@type': 'CreativeWork', name: s.label, url: s.url, publisher: s.publisher })),
      },
    },
    active: '/projects',
    body,
  })
}

// ---------------------------------------------------------------- states

function statsTableRow(s: StateStats): string {
  return `<tr><th scope="row"><a href="/states/${s.slug}">${esc(s.state)}</a></th><td>${s.total}</td><td>${s.byStatus.Operational}</td><td>${s.byStatus['Partially Open']}</td><td>${s.byStatus['Under Construction']}</td><td>${s.byStatus.Planned}</td><td>${s.delayed}</td><td>${s.highConfidence}/${s.total}</td></tr>`
}

const COVERAGE_NOTE =
  'Counts cover only the projects Bharat Build tracks, not every project in a state. A state with more entries is not necessarily building more; it may simply be better covered. No ranking is implied.'

export function statesIndexPage(projects: Project[]): string {
  const stats = allStateStats(projects)
  const body = `
    <section class="intro"><h1>State infrastructure dashboards</h1>
      <p>Compare states on the same measures, all counted from the project list. A project that crosses several states is counted in each.</p>
      <p class="warn">${esc(COVERAGE_NOTE)}</p>
      <p>For states ranked by metro running today (official figures) and by projects finished or delayed, see the <a href="/leaderboard">state leaderboard</a>.</p></section>
    <div class="table-wrap"><table>
      <caption>Tracked projects by state (sorted by number tracked, then name)</caption>
      <thead><tr><th scope="col">State or UT</th><th scope="col">Tracked</th><th scope="col">Operational</th><th scope="col">Partly open</th><th scope="col">Under construction</th><th scope="col">Planned</th><th scope="col">Delayed (sourced)</th><th scope="col">High-confidence records</th></tr></thead>
      <tbody>${stats.map(statsTableRow).join('')}</tbody>
    </table></div>
    <p class="muted">“Delayed” counts only projects with two sourced targets where the later target is later. Projects without that evidence are not counted as delayed or on time.</p>`
  return layout({
    meta: {
      path: '/states',
      title: 'Infrastructure projects by Indian state | Bharat Build',
      description: 'Compare tracked expressway, rail, metro, airport, bridge and port projects across Indian states, with clear notes on coverage.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build state dashboards',
    },
    active: '/states',
    body,
  })
}

function bar(label: string, value: number, max: number, color: string): string {
  const pct = max ? Math.round((value / max) * 100) : 0
  return `<div class="bar-row"><span class="bar-label">${esc(label)}</span><span class="bar" role="img" aria-label="${esc(label)}: ${value}"><i style="width:${pct}%;background:${color}"></i></span><b>${value}</b></div>`
}

export function statePage(projects: Project[], state: string): string {
  const s = stateStats(projects, state)
  const max = Math.max(...Object.values(s.byCategory), 1)
  const groups = STATUS_ORDER.map((status) => {
    const list = s.projects.filter((p) => p.status === status)
    if (!list.length) return ''
    return `<h3>${statusBadge(status)} <span class="muted">(${list.length})</span></h3><ul class="plain">${list
      .map((p) => `<li><a href="${directoryPath(p)}">${esc(p.name)}</a> — ${esc(p.expectedOpening)}</li>`)
      .join('')}</ul>`
  }).join('')
  const body = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/states">States</a> › <span>${esc(state)}</span></nav>
    <section class="intro"><h1>${esc(state)}: tracked infrastructure</h1>
      <p class="warn">${esc(COVERAGE_NOTE)}</p></section>
    <section class="kpis" aria-label="Summary">
      <div><b>${s.total}</b><span>Tracked projects</span></div>
      <div><b>${s.byStatus.Operational}</b><span>Operational</span></div>
      <div><b>${s.byStatus['Partially Open']}</b><span>Partly open</span></div>
      <div><b>${s.byStatus['Under Construction']}</b><span>Under construction</span></div>
      <div><b>${s.byStatus.Planned}</b><span>Proposed or approved</span></div>
      <div><b>${s.delayed}</b><span>Delayed (sourced)</span></div>
    </section>
    <section aria-labelledby="cat-h"><h2 id="cat-h">By category</h2>${CATEGORY_ORDER.filter((c) => s.byCategory[c] > 0)
      .map((c) => bar(CATEGORY_META[c].label, s.byCategory[c], max, CATEGORY_META[c].color))
      .join('')}</section>
    <section aria-labelledby="pl-h"><h2 id="pl-h">Projects</h2>${groups}</section>
    <p class="muted">${s.highConfidence} of ${s.total} records here have high confidence (key facts from an official source). Missing costs or targets are shown on each project page as “${NOT_VERIFIED}”.</p>
    ${sisterSection({ state })}`
  return layout({
    meta: {
      path: statePath(state),
      title: `${state} infrastructure projects: status and sources | Bharat Build`,
      description: `${s.total} tracked infrastructure projects in ${state}: ${s.byStatus.Operational} operational, ${s.byStatus['Partially Open']} partly open, ${s.byStatus['Under Construction']} under construction.`,
      image: `${SITE_URL}/og/home.png`,
      imageAlt: `Infrastructure in ${state} on Bharat Build`,
    },
    active: '/states',
    body,
  })
}

// ---------------------------------------------------------------- timeline

function eventItem(e: TimelineEvent): string {
  return `<li data-cat="${e.project.category}" data-status="${esc(e.project.status)}" data-states="${esc(e.project.states.join('|'))}">
    <span class="tl-date">${esc(formatDate(e.milestone.date))}</span>
    <a href="${directoryPath(e.project)}">${esc(e.project.name)}</a>: ${esc(e.milestone.label)} ${sourceLink(e.source)}</li>`
}

export function timelinePage(projects: Project[]): string {
  const { actual, targets } = timelineEvents(projects)
  const years = [...new Set(actual.map((e) => e.year))].sort((a, b) => b - a)
  const perYear = eventsPerYear(actual)
  const states = [...new Set(projects.flatMap((p) => p.states))].sort((a, b) => a.localeCompare(b))
  const body = `
    <section class="intro"><h1>Infrastructure timeline</h1>
      <p>Documented openings and milestones by year, each with its source. Stated targets are listed separately below, because a target is not an event.</p></section>
    <form class="filters" id="tl-filters" aria-label="Filter timeline">
      <label>Category <select name="cat"><option value="">All</option>${CATEGORY_ORDER.map((c) => `<option value="${c}">${esc(CATEGORY_META[c].label)}</option>`).join('')}</select></label>
      <label>State <select name="state"><option value="">All</option>${states.map((s) => `<option>${esc(s)}</option>`).join('')}</select></label>
      <label>Status today <select name="status"><option value="">All</option>${STATUS_ORDER.map((s) => `<option>${esc(s)}</option>`).join('')}</select></label>
    </form>
    <div class="table-wrap"><table class="compact"><caption>Documented events per year (same dataset for every year)</caption>
      <thead><tr><th scope="col">Year</th><th scope="col">Events</th></tr></thead>
      <tbody>${perYear.map((y) => `<tr><th scope="row">${y.year}</th><td>${y.count}</td></tr>`).join('')}</tbody></table></div>
    <section aria-labelledby="actual-h"><h2 id="actual-h">What happened</h2>
      ${years
        .map(
          (year) =>
            `<section class="year"><h3>${year}</h3><ul class="events">${actual
              .filter((e) => e.year === year)
              .map(eventItem)
              .join('')}</ul></section>`,
        )
        .join('')}
    </section>
    <section aria-labelledby="target-h" class="targets"><h2 id="target-h">Stated targets (projections, not events)</h2>
      <p class="warn">These are dates officials or reports have given. Some have already passed without a confirmed opening.</p>
      <ul class="events">${targets.map(eventItem).join('')}</ul>
    </section>
    <p class="muted">The record before 2021 is thin: only events with a linked source are shown, so earlier years look quieter than they were.</p>`
  return layout({
    meta: {
      path: '/timeline',
      title: 'India infrastructure timeline: openings and milestones | Bharat Build',
      description: 'Year-by-year record of documented openings and approvals of major Indian infrastructure projects, separate from stated future targets.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build timeline',
    },
    active: '/timeline',
    body,
  })
}

// ---------------------------------------------------------------- accountability

export function accountabilityPage(projects: Project[]): string {
  const delayed = projects
    .map((p) => ({ p, r: recordFor(p) }))
    .map(({ p, r }) => ({ p, r, d: delayInfo(r) }))
    .filter((x) => x.d)
    .sort((a, b) => b.d!.slipYears - a.d!.slipYears || a.p.name.localeCompare(b.p.name))
  const costs = projects
    .map((p) => ({ p, r: recordFor(p) }))
    .map(({ p, r }) => ({ p, r, c: costChange(r) }))
    .filter((x) => x.c)
    .sort((a, b) => b.c!.changePct - a.c!.changePct)
  const passed = projects.filter((p) => targetPassed(recordFor(p)))
  const body = `
    <section class="intro"><h1>Delays and cost changes</h1>
      <p>Original announced targets and approved costs compared with later documented ones. Earlier figures are kept, not overwritten.</p>
      <p class="warn">A later date or a higher cost is shown as documented. It does not by itself indicate corruption, misconduct or anyone’s responsibility. Reasons appear only where a source gives one.</p></section>
    <section aria-labelledby="d-h"><h2 id="d-h">Targets that moved (${delayed.length})</h2>
      <div class="table-wrap"><table>
      <thead><tr><th scope="col">Project</th><th scope="col">Original target</th><th scope="col">Latest target</th><th scope="col">Moved by</th><th scope="col">Documented reason</th></tr></thead>
      <tbody>${delayed
        .map(
          ({ p, d }) =>
            `<tr><th scope="row"><a href="${directoryPath(p)}">${esc(p.name)}</a></th><td>${esc(d!.originalText)} ${sourceLink(d!.originalSource)}</td><td>${esc(d!.latestText)} ${sourceLink(d!.latestSource)}</td><td>${d!.slipYears} yr</td><td>${d!.reason ? `${esc(d!.reason.text)} ${sourceLink(d!.reason.source)}` : '<span class="muted">Not documented</span>'}</td></tr>`,
        )
        .join('')}</tbody></table></div></section>
    <section aria-labelledby="p-h"><h2 id="p-h">Stated target passed, not confirmed open (${passed.length})</h2>
      <ul class="plain">${passed.map((p) => `<li><a href="${directoryPath(p)}">${esc(p.name)}</a> — ${esc(p.expectedOpening)}</li>`).join('')}</ul></section>
    <section aria-labelledby="c-h"><h2 id="c-h">Cost changes (${costs.length})</h2>
      <div class="table-wrap"><table>
      <thead><tr><th scope="col">Project</th><th scope="col">Earlier figure</th><th scope="col">Later figure</th><th scope="col">Change</th></tr></thead>
      <tbody>${costs
        .map(
          ({ p, r, c }) =>
            `<tr><th scope="row"><a href="${directoryPath(p)}">${esc(p.name)}</a></th><td>${esc(formatCrore(c!.from.crore))}<br /><small>${esc(c!.from.note)}</small> ${sourceLink(sourceById(r, c!.from.source))}</td><td>${esc(formatCrore(c!.to.crore))}<br /><small>${esc(c!.to.note)}</small> ${sourceLink(sourceById(r, c!.to.source))}</td><td>${c!.changePct > 0 ? '+' : ''}${c!.changePct}%</td></tr>`,
        )
        .join('')}</tbody></table></div>
      <p class="muted">Only projects with both an earlier approved figure and a later revised figure are compared. Figures are in nominal rupees and are not adjusted for inflation or changes in scope.</p></section>`
  return layout({
    meta: {
      path: '/accountability',
      title: 'Delays and cost changes in Indian infrastructure projects | Bharat Build',
      description: 'Original versus latest documented targets and costs for major Indian infrastructure projects, with sources and no speculation.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build accountability view',
    },
    active: '/accountability',
    body,
  })
}

// ---------------------------------------------------------------- data page

export function dataPage(projects: Project[]): string {
  const allSources = projects.flatMap((p) => recordFor(p).sources.map((s) => ({ p, s })))
  const byPublisher = new Map<string, Array<{ p: Project; s: SourceRef }>>()
  for (const item of allSources) {
    const list = byPublisher.get(item.s.publisher) ?? []
    list.push(item)
    byPublisher.set(item.s.publisher, list)
  }
  const publishers = [...byPublisher.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
  const conf = { high: 0, medium: 0, low: 0 }
  for (const p of projects) conf[recordFor(p).confidence] += 1
  const body = `
    <section class="intro"><h1>Data, sources and methods</h1>
      <p>Bharat Build tracks ${projects.length} projects. Every cost, date and target shown links to the page it came from. Where no source states a figure, the site says “${NOT_VERIFIED}” instead of estimating.</p></section>
    <section aria-labelledby="m-h"><h2 id="m-h">How records are checked</h2><ul>
      <li>Each project record was checked against its linked pages on ${esc(formatDate(DATA_AS_OF))}. Official sources (PIB, PM India, News On AIR, state agencies and lenders such as JICA) are preferred; news and trade reports fill gaps and lower the confidence rating.</li>
      <li>Status uses four map levels (operational, partly open, under construction, planned) and a finer stage (proposed, approved, tendering, under construction, partially operational, operational, cancelled).</li>
      <li>“Delayed” is shown only when two sourced targets exist and the later one is later. Completion percentages are never estimated from elapsed time.</li>
      <li>Earlier targets and costs are kept next to later ones so changes stay visible.</li>
      <li>Journey times are labelled as official, reported, or a Bharat Build estimate. The calculator is always the user’s own calculation.</li>
      <li>Map lines are hand-drawn through main stops and are indicative only. They are not surveyed alignments and should not be used for land or property decisions.</li>
      <li>Updates are made by hand in the open repository and reviewed before they go live. No data is collected from visitors.</li>
    </ul></section>
    <section aria-labelledby="c-h"><h2 id="c-h">Confidence</h2><ul>
      <li>${conf.high} high — ${esc(CONFIDENCE_LABEL.high)}</li>
      <li>${conf.medium} medium — ${esc(CONFIDENCE_LABEL.medium)}</li>
      <li>${conf.low} low — ${esc(CONFIDENCE_LABEL.low)}</li></ul></section>
    <section aria-labelledby="comp-h"><h2 id="comp-h">Data completeness</h2>
      <div class="table-wrap"><table class="compact"><thead><tr><th scope="col">Field</th><th scope="col">Projects with it</th><th scope="col">Share</th></tr></thead>
      <tbody>${completeness(projects)
        .map((c) => `<tr><th scope="row">${esc(c.field)}</th><td>${c.have} of ${c.total}</td><td>${Math.round((c.have / c.total) * 100)}%</td></tr>`)
        .join('')}</tbody></table></div></section>
    <section aria-labelledby="s-h"><h2 id="s-h">Source inventory (${allSources.length} links, ${publishers.length} publishers)</h2>
      ${publishers
        .map(
          ([publisher, list]) =>
            `<details><summary>${esc(publisher)} <span class="muted">(${list.length}${list[0].s.official ? ', official' : ''})</span></summary><ul>${list
              .map(
                ({ p, s }) =>
                  `<li><a href="${directoryPath(p)}">${esc(p.shortName)}</a>: <a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.label)}</a> (${esc(formatDate(s.published))})</li>`,
              )
              .join('')}</ul></details>`,
        )
        .join('')}</section>
    <section aria-labelledby="l-h"><h2 id="l-h">Known limitations</h2><ul>
      <li>District coverage, package-wise progress and surveyed route geometry are not yet compiled from official sources.</li>
      <li>Lengths carried over from the earlier dataset were not all re-checked line by line; costs and dates were.</li>
      <li>Basemap: Esri World Dark Gray Canvas (attribution shown on the map). International boundaries on the basemap are drawn by the tile provider, not by Bharat Build.</li>
    </ul></section>`
  return layout({
    meta: {
      path: '/data',
      title: 'Data sources and methods | Bharat Build',
      description: 'How Bharat Build checks Indian infrastructure project data: sources, confidence levels, completeness and known limitations.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build data and sources',
    },
    active: '/data',
    body,
  })
}

// ---------------------------------------------------------------- fallback for the map app

function officialSource(project: Project): SourceRef | undefined {
  const record = recordFor(project)
  return record.sources.find((source) => source.official) ?? record.sources[0]
}

function projectFacts(project: Project): string {
  const record = recordFor(project)
  const source = officialSource(project)
  const length =
    project.lengthKm !== undefined ? `${project.lengthKm} km` : (project.capacity ?? NOT_VERIFIED)
  const summary = project.highlights[0] ?? project.expectedOpening
  return `<dl>
      <div><dt>Status</dt><dd>${esc(project.status)}</dd></div>
      <div><dt>Category</dt><dd>${esc(CATEGORY_META[project.category].label)}</dd></div>
      <div><dt>Timeline</dt><dd>${esc(project.expectedOpening)}</dd></div>
      <div><dt>Cost</dt><dd>${costCell(project, record)}</dd></div>
      <div><dt>Length</dt><dd>${esc(length)}</dd></div>
      <div><dt>Cities</dt><dd>${esc(project.keyCities.join(', '))}</dd></div>
    </dl>
    <p>${esc(summary)}</p>
    ${
      source
        ? `<p>Official source: <a href="${esc(source.url)}" rel="noopener" target="_blank">${esc(source.publisher)}: ${esc(source.label)}</a></p>`
        : ''
    }`
}

/** Readable content placed inside #root of map pages; React replaces it once the map app starts. */
export function mapFallback(projects: Project[], focus?: Project): string {
  const list = projects
    .map((p) => `<li><a href="${directoryPath(p)}">${esc(p.name)}</a> — ${esc(p.status)}</li>`)
    .join('')
  const lead = focus
    ? `<h1>${esc(focus.name)}</h1>${projectFacts(focus)}<p><a href="${directoryPath(focus)}">Read the full project page with sources</a></p>`
    : `<h1>Bharat Build</h1><p>A free map and directory of India’s major expressways, bullet train and rail corridors, metro lines, airports, bridges and ports, with status, targets and sources.</p>`
  return `<div class="bb-fallback">${lead}<p><a href="/near-me">Projects near me</a> · <a href="/projects">Browse all ${projects.length} projects</a> · <a href="/states">States</a> · <a href="/timeline">Timeline</a> · <a href="/data">Data &amp; sources</a></p><ul>${list}</ul></div>`
}

/** City map pages: city name plus nearby projects ranked by travel time saved. */
export function cityMapFallback(city: City, nearby: Project[]): string {
  const list = nearby
    .map(
      (project) =>
        `<li><a href="${directoryPath(project)}">${esc(project.name)}</a> — ${esc(project.status)} · ${esc(project.expectedOpening)}</li>`,
    )
    .join('')
  return `<div class="bb-fallback"><h1>Infrastructure projects near ${esc(city.name)}</h1><p>${nearby.length} flagship projects ranked by travel time saved.</p><ol>${list}</ol><p><a href="/projects">Browse all projects</a> · <a href="/">Open the map</a></p></div>`
}

// ---------------------------------------------------------------- sitemap

export function staticPaths(projects: Project[]): string[] {
  const states = [...new Set(projects.flatMap((p) => p.states))]
  return [
    '/projects',
    ...projects.map(directoryPath),
    '/states',
    ...states.map(statePath),
    '/timeline',
    '/accountability',
    '/data',
  ]
}

