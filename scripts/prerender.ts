/**
 * Runs after `vite build`. Writes static share pages and preview images so every
 * project and city link shows its own title and picture on WhatsApp, X and Google.
 * Output is plain static files: nothing runs on the server.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { CITIES } from '../src/data/cities'
import { PROJECTS } from '../src/data/projects'
import { cityCardSvg, homeCardSvg, OG_SIZE, projectCardSvg } from '../src/lib/card'
import { projectsNearCity } from '../src/lib/filters'
import { slugify } from '../src/lib/insights'
import { buildIcs, icsPath, milestoneFor } from '../src/lib/ics'
import { applyHead, cityMeta, HOME_META, projectMeta, robotsTxt, sitemapXml } from '../src/lib/pages'
import { STATIC_CSS, STATIC_JS } from '../src/lib/staticAssets'
import { LEADERBOARD_CSS, leaderboardPage, leaderboardPath } from '../src/lib/leaderboard'
import { COUNTDOWN_CSS, COUNTDOWN_JS, countdownPage, countdownPath } from '../src/lib/openingCountdown'
import { KYA_BADLA_CSS, kyaBadlaPages, latestEdition, whatsappText, whatsappTextPath } from '../src/lib/kyaBadla'
import { VANDE_BHARAT_CSS, vandeBharatPage, vandeBharatPath } from '../src/lib/vandeBharatPage'
import { BUDGET_CSS, budgetPage, budgetPath } from '../src/lib/budget'
import { SEARCH_CSS, SEARCH_JS, buildSearchIndex, countByKind, searchIndexPath, searchPage, searchPath } from '../src/lib/searchIndex'
import { TRANSIT_FEEDS } from '../src/data/transitSources'
import type { CompiledFeed } from '../src/data/transitTypes'
import { transitMapLines, transitPages, transitSearchIndex, type LoadedFeed } from '../src/lib/transitPages'
import { comparePages } from '../src/lib/comparePages'
import {
  accountabilityPage,
  dataPage,
  cityMapFallback,
  directoryPage,
  mapFallback,
  projectPage,
  statePage,
  staticPaths,
  statesIndexPage,
  timelinePage,
} from '../src/lib/staticPages'

const root = resolve(process.cwd())
const dist = join(root, 'dist')
const fontDir = join(root, 'scripts', 'fonts')
const fontFiles = readdirSync(fontDir)
  .filter((name) => name.endsWith('.otf') || name.endsWith('.ttf'))
  .map((name) => join(fontDir, name))

function png(svg: string, file: string) {
  const image = new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_SIZE.width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Inter' },
  }).render()
  writeFileSync(file, image.asPng())
}

const template = readFileSync(join(dist, 'index.html'), 'utf8')
mkdirSync(join(dist, 'p'), { recursive: true })
mkdirSync(join(dist, 'city'), { recursive: true })
mkdirSync(join(dist, 'og', 'p'), { recursive: true })
mkdirSync(join(dist, 'og', 'city'), { recursive: true })
mkdirSync(join(dist, 'ics'), { recursive: true })

/** Puts readable HTML inside #root so map pages work without JavaScript and for crawlers. */
function withFallback(html: string, fallback: string): string {
  const marker = '<div id="root"></div>'
  if (!html.includes(marker)) throw new Error('index.html is missing the root element')
  return html.replace(marker, `<div id="root">${fallback}</div>`)
}

writeFileSync(join(dist, 'index.html'), withFallback(applyHead(template, HOME_META), mapFallback(PROJECTS)))
png(homeCardSvg(PROJECTS, OG_SIZE), join(dist, 'og', 'home.png'))

let reminders = 0
for (const project of PROJECTS) {
  const projectHtml = withFallback(applyHead(template, projectMeta(project)), mapFallback(PROJECTS, project))
  mkdirSync(join(dist, 'p', project.id), { recursive: true })
  writeFileSync(join(dist, 'p', `${project.id}.html`), projectHtml)
  writeFileSync(join(dist, 'p', project.id, 'index.html'), projectHtml)
  png(projectCardSvg(project, PROJECTS, OG_SIZE), join(dist, 'og', 'p', `${project.id}.png`))
  const milestone = milestoneFor(project.id)
  if (milestone && project.status !== 'Operational') {
    writeFileSync(join(dist, icsPath(project.id).slice(1)), buildIcs(project, milestone))
    reminders += 1
  }
}

for (const city of CITIES) {
  const nearby = projectsNearCity(PROJECTS, city.id)
  const cityHtml = withFallback(applyHead(template, cityMeta(city, PROJECTS)), cityMapFallback(city, nearby))
  mkdirSync(join(dist, 'city', city.id), { recursive: true })
  writeFileSync(join(dist, 'city', `${city.id}.html`), cityHtml)
  writeFileSync(join(dist, 'city', city.id, 'index.html'), cityHtml)
  png(
    cityCardSvg(city, projectsNearCity(PROJECTS, city.id), PROJECTS, OG_SIZE),
    join(dist, 'og', 'city', `${city.id}.png`),
  )
}

// Static, JavaScript-free pages: directory, project dashboards, states, timeline, accountability, data.
mkdirSync(join(dist, 'projects'), { recursive: true })
mkdirSync(join(dist, 'states'), { recursive: true })
writeFileSync(join(dist, 'static.css'), STATIC_CSS + KYA_BADLA_CSS + LEADERBOARD_CSS + VANDE_BHARAT_CSS + BUDGET_CSS + COUNTDOWN_CSS + SEARCH_CSS)
writeFileSync(join(dist, 'static.js'), STATIC_JS + COUNTDOWN_JS + SEARCH_JS)
writeFileSync(join(dist, 'projects.html'), directoryPage(PROJECTS))
for (const project of PROJECTS) {
  writeFileSync(join(dist, 'projects', `${project.id}.html`), projectPage(project))
}
const states = [...new Set(PROJECTS.flatMap((project) => project.states))]
writeFileSync(join(dist, 'states.html'), statesIndexPage(PROJECTS))
for (const state of states) {
  writeFileSync(join(dist, 'states', `${slugify(state)}.html`), statePage(PROJECTS, state))
}
writeFileSync(join(dist, 'timeline.html'), timelinePage(PROJECTS))
writeFileSync(join(dist, 'accountability.html'), accountabilityPage(PROJECTS))
writeFileSync(join(dist, 'data.html'), dataPage(PROJECTS))
writeFileSync(join(dist, `${leaderboardPath.slice(1)}.html`), leaderboardPage(PROJECTS))
writeFileSync(join(dist, `${countdownPath.slice(1)}.html`), countdownPage(PROJECTS))

// Transit side: official timetables compiled into src/data/transit by scripts/transit/compile.ts.
const transitDir = join(root, 'src', 'data', 'transit')
const feeds: LoadedFeed[] = TRANSIT_FEEDS.flatMap((source) => {
  const file = join(transitDir, `${source.id}.json`)
  try {
    return [{ source, data: JSON.parse(readFileSync(file, 'utf8')) as CompiledFeed }]
  } catch {
    return []
  }
})
// The date in India decides whether a timetable is shown as old.
const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10)
const tPages = transitPages(feeds, today)
for (const page of tPages) {
  const file = join(dist, `${page.path.slice(1)}.html`)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, page.html)
}
mkdirSync(join(dist, 'transit'), { recursive: true })
writeFileSync(join(dist, 'transit', 'search.json'), JSON.stringify(transitSearchIndex(feeds)))
writeFileSync(join(dist, 'transit', 'lines.json'), JSON.stringify(transitMapLines(feeds)))

// Kya badla is hafte: weekly page of official changes (src/data/kyaBadla.ts).
const kbPages = kyaBadlaPages()
for (const page of kbPages) {
  const file = join(dist, `${page.path.slice(1)}.html`)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, page.html)
}
writeFileSync(join(dist, whatsappTextPath.slice(1)), whatsappText(latestEdition()))

// Vande Bharat and Namo Bharat tracker (src/data/vandeBharat.ts).
writeFileSync(join(dist, `${vandeBharatPath.slice(1)}.html`), vandeBharatPage())

// Budget special: Union Budget figures for infrastructure (src/data/budget.ts).
writeFileSync(join(dist, 'budget.html'), budgetPage(today))

// Shehar vs shehar: one page per pair of cities.
const cPages = comparePages(feeds)
for (const page of cPages) {
  const file = join(dist, `${page.path.slice(1)}.html`)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, page.html)
}

// Search everything: one index over the site's own data, every link checked against the files written above.
const searchIndex = buildSearchIndex({ projects: PROJECTS, transit: transitSearchIndex(feeds) })
writeFileSync(join(dist, `${searchPath.slice(1)}.html`), searchPage(searchIndex))
const pageExists = (u: string) =>
  u === '/' ? existsSync(join(dist, 'index.html')) : existsSync(join(dist, `${u.slice(1)}.html`)) || existsSync(join(dist, u.slice(1), 'index.html'))
const missing = [...new Set(searchIndex.map((e) => e.u))].filter((u) => !pageExists(u))
if (missing.length) throw new Error(`Search links to pages the build did not write: ${missing.slice(0, 5).join(', ')}`)
writeFileSync(join(dist, searchIndexPath.slice(1)), JSON.stringify(searchIndex))
const searchCounts = countByKind(searchIndex)

writeFileSync(
  join(dist, 'sitemap.xml'),
  sitemapXml(PROJECTS, [...staticPaths(PROJECTS), ...tPages.map((p) => p.path), ...kbPages.map((p) => p.path), leaderboardPath, vandeBharatPath, budgetPath, countdownPath, searchPath, ...cPages.map((p) => p.path)]),
)
writeFileSync(join(dist, 'robots.txt'), robotsTxt())

console.log(
  `prerender: ${PROJECTS.length} map links, ${CITIES.length} city pages, ${PROJECTS.length + CITIES.length + 1} preview images, ${reminders} calendar reminders, ` +
    `${PROJECTS.length} project pages, ${states.length} state pages, directory, timeline, accountability, data, leaderboard, countdown, ${tPages.length} transit pages from ${feeds.length} official feeds, ${kbPages.length} Kya badla pages, Vande Bharat tracker, budget page, search (${searchIndex.length} entries: ${JSON.stringify(searchCounts)}), ${cPages.length} city comparison pages, sitemap and robots.txt`,
)
