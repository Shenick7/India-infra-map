/**
 * Runs after `vite build`. Writes static share pages and preview images so every
 * project and city link shows its own title and picture on WhatsApp, X and Google.
 * Output is plain static files: nothing runs on the server.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { CITIES } from '../src/data/cities'
import { PROJECTS } from '../src/data/projects'
import { cityCardSvg, homeCardSvg, OG_SIZE, projectCardSvg } from '../src/lib/card'
import { projectsNearCity } from '../src/lib/filters'
import { slugify } from '../src/lib/insights'
import { buildIcs, icsPath, milestoneFor } from '../src/lib/ics'
import { applyHead, cityMeta, HOME_META, projectMeta, robotsTxt, sitemapXml } from '../src/lib/pages'
import { GOOGLE_SITE_VERIFICATION } from '../src/lib/site'
import { STATIC_CSS, STATIC_JS } from '../src/lib/staticAssets'
import { LEADERBOARD_CSS, leaderboardPage, leaderboardPath } from '../src/lib/leaderboard'
import { COUNTDOWN_CSS, COUNTDOWN_JS, countdownPage, countdownPath } from '../src/lib/openingCountdown'
import { INSTALL_CSS, INSTALL_JS, appPage, appPath, offlinePage, offlinePath, serviceWorkerJs } from '../src/lib/installApp'
import { KYA_BADLA_CSS, kyaBadlaPages, latestEdition, whatsappText, whatsappTextPath } from '../src/lib/kyaBadla'
import { VANDE_BHARAT_CSS, vandeBharatPage, vandeBharatPath } from '../src/lib/vandeBharatPage'
import { BUDGET_CSS, budgetPage, budgetPath } from '../src/lib/budget'
import { QUIZ_CSS, QUIZ_JS, quizPage, quizPath } from '../src/lib/quiz'
import { SEARCH_CSS, SEARCH_JS, buildSearchIndex, countByKind, searchIndexPath, searchPage, searchPath } from '../src/lib/searchIndex'
import { PORTS_CSS, portsPage, portsPath } from '../src/lib/ports'
import { POWER_CSS, powerPage, powerPath } from '../src/lib/power'
import { fileCsv, OPEN_DATA_CSS, openDataFiles, openDataPage, openDataPath, openDataReadme } from '../src/lib/openData'
import { FOLLOW_CSS, FOLLOW_JS, feeds as atomFeeds, followData, followDataPath, followPage, followPath } from '../src/lib/follow'
import { HIGHWAYS_CSS, highwaysPage, highwaysPath } from '../src/lib/highwaysPages'
import { PINCODE_CSS, pinDataDir, pinFiles, pincodePage, pincodePath } from '../src/lib/pincode'
import { NEAR_ME_CSS, NEAR_ME_JS, nearMePage, nearMePath } from '../src/lib/nearMe'
import { AIRPORTS_CSS, airportsPage, airportsPath } from '../src/lib/airportsPage'
import { TRANSIT_FEEDS } from '../src/data/transitSources'
import type { CompiledFeed } from '../src/data/transitTypes'
import { transitMapLines, transitPages, transitSearchIndex, type LoadedFeed } from '../src/lib/transitPages'
import { comparePages } from '../src/lib/comparePages'
import { I18N_CSS, TRANSLATED_LANGS } from '../src/lib/i18n'
import { translatedPages } from '../src/lib/translatedPages'
import { embedCards, embedIndexPage, embedPath } from '../src/lib/embedPages'
import { sisterFooter } from '../src/lib/sisterLinks'
import { STATION_KE_PAAS_CSS, stationKePaasPages } from '../src/lib/stationKePaas'
import type { StationNearbyFile } from '../src/data/stationNearbyRules'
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

/** 301 every duplicate `.../index.html` URL to the clean path Cloudflare Pages serves. */
function writePagesRedirects(distDir: string) {
  const lines = [
    '# Preserve aliases for duplicate HTML files so Bharat Build URLs stay without trailing slashes.',
    '/index.html / 301',
  ]
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) {
        walk(full)
        continue
      }
      if (name !== 'index.html') continue
      const rel = relative(distDir, full).replaceAll('\\', '/')
      if (rel === 'index.html') continue
      const clean = `/${rel.slice(0, -'/index.html'.length)}`
      lines.push(`/${rel} ${clean} 301`)
    }
  }
  walk(distDir)
  const [header, home, ...rest] = lines
  rest.sort()
  writeFileSync(join(distDir, '_redirects'), `${[header, home, ...rest].join('\n')}\n`)
}

function png(svg: string, file: string) {
  const image = new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_SIZE.width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Inter' },
  }).render()
  writeFileSync(file, image.asPng())
}

const headersSrc = join(root, 'public', '_headers')
if (!existsSync(headersSrc)) throw new Error('public/_headers is missing')
copyFileSync(headersSrc, join(dist, '_headers'))
if (!existsSync(join(dist, '404.html'))) {
  const notFound = join(root, 'public', '404.html')
  if (!existsSync(notFound)) throw new Error('public/404.html is missing')
  copyFileSync(notFound, join(dist, '404.html'))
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

/** Crawlable footer outside #root so React mounting does not remove the links. Homepage only. */
function withCrawlableFooter(html: string): string {
  if (html.includes('class="more-free-tools"')) return html
  if (!html.includes('</body>')) throw new Error('homepage is missing </body>')
  return html.replace('</body>', `    <footer class="site-foot crawl-foot">${sisterFooter()}</footer>\n  </body>`)
}

const homeHtml = withCrawlableFooter(withFallback(applyHead(template, HOME_META), mapFallback(PROJECTS)))
for (const token of GOOGLE_SITE_VERIFICATION) {
  if (!homeHtml.includes(`google-site-verification" content="${token}"`)) {
    throw new Error(`Homepage is missing Google verification tag ${token}`)
  }
}
if (!homeHtml.includes('More free tools from us') || homeHtml.includes('https://bharatbuild-site.pages.dev/near-me')) {
  throw new Error('Homepage crawlable footer is missing the other free tools, or still lists Bharat Build')
}
writeFileSync(join(dist, 'index.html'), homeHtml)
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
writeFileSync(join(dist, 'static.css'), STATIC_CSS + KYA_BADLA_CSS + LEADERBOARD_CSS + VANDE_BHARAT_CSS + BUDGET_CSS + COUNTDOWN_CSS + INSTALL_CSS + SEARCH_CSS + QUIZ_CSS + PORTS_CSS + POWER_CSS + OPEN_DATA_CSS + FOLLOW_CSS + HIGHWAYS_CSS + I18N_CSS + AIRPORTS_CSS + STATION_KE_PAAS_CSS + PINCODE_CSS + NEAR_ME_CSS)
writeFileSync(join(dist, 'static.js'), STATIC_JS + COUNTDOWN_JS + INSTALL_JS + SEARCH_JS + QUIZ_JS + FOLLOW_JS + NEAR_ME_JS)
writeFileSync(join(dist, 'sw.js'), serviceWorkerJs())
writeFileSync(join(dist, `${appPath.slice(1)}.html`), appPage())
writeFileSync(join(dist, `${offlinePath.slice(1)}.html`), offlinePage())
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
// Weekly quiz: five official-source questions picked by the ISO week in India (src/lib/quiz.ts).
writeFileSync(join(dist, `${quizPath.slice(1)}.html`), quizPage(PROJECTS))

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
// Station ke paas: places near metro stations, trimmed from OpenStreetMap (src/data/stationNearby.json, ODbL).
const nearby = JSON.parse(readFileSync(join(root, 'src', 'data', 'stationNearby.json'), 'utf8')) as StationNearbyFile
const tPages = transitPages(feeds, today, new Set(nearby.cities.map((c) => c.id)))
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

// Airports aaj aur kal: AAI's monthly traffic tables and airport list (src/data/airports.ts).
writeFileSync(join(dist, `${airportsPath.slice(1)}.html`), airportsPage())

// Budget special: Union Budget figures for infrastructure (src/data/budget.ts).
writeFileSync(join(dist, 'budget.html'), budgetPage(today))

// Ports and waterways: major ports today and port projects coming (src/data/ports.ts).
writeFileSync(join(dist, `${portsPath.slice(1)}.html`), portsPage())
// Bijli aur paani: power and water, aaj aur kal (src/data/power.ts).
writeFileSync(join(dist, `${powerPath.slice(1)}.html`), powerPage())
// Highways: NH length and toll plazas today beside expressways being built (src/data/highways.ts).
writeFileSync(join(dist, `${highwaysPath.slice(1)}.html`), highwaysPage())
// Mera pin code: the page, plus one small JSON file per first three digits (src/lib/pincode.ts).
writeFileSync(join(dist, `${pincodePath.slice(1)}.html`), pincodePage())
writeFileSync(join(dist, `${nearMePath.slice(1)}.html`), nearMePage())
const pinGroups = pinFiles()
mkdirSync(join(dist, pinDataDir.slice(1)), { recursive: true })
for (const [prefix, group] of pinGroups) writeFileSync(join(dist, pinDataDir.slice(1), `${prefix}.json`), JSON.stringify(group))

// Shehar vs shehar: one page per pair of cities.
const cPages = comparePages(feeds)
for (const page of cPages) {
  const file = join(dist, `${page.path.slice(1)}.html`)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, page.html)
}

// Embed cards: small standalone cards for other sites' iframes, and the /embed page that explains them.
const eCards = embedCards(feeds)
for (const page of eCards) {
  const file = join(dist, `${page.path.slice(1)}.html`)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, page.html)
}
writeFileSync(join(dist, `${embedPath.slice(1)}.html`), embedIndexPage(feeds))

// Translated pages (Hindi first): /hi, /hi/projects, /hi/projects/<id>, /hi/transit, /hi/states...
const skpPages = stationKePaasPages(nearby)
for (const page of skpPages) {
  const file = join(dist, `${page.path.slice(1)}.html`)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, page.html)
}

const trPages = TRANSLATED_LANGS.flatMap((lang) => translatedPages(PROJECTS, feeds, today, lang))
for (const page of trPages) {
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

// Open data: every list as a CSV, written from the same data modules (src/lib/openData.ts).
const openFiles = openDataFiles(PROJECTS, feeds)
mkdirSync(join(dist, 'open-data'), { recursive: true })
for (const file of openFiles) writeFileSync(join(dist, 'open-data', file.name), fileCsv(file))
writeFileSync(join(dist, 'open-data', 'README.txt'), openDataReadme(openFiles))
writeFileSync(join(dist, `${openDataPath.slice(1)}.html`), openDataPage(openFiles))

// Follow a project: page, current status file for the browser to compare, and Atom feeds.
mkdirSync(join(dist, 'follow'), { recursive: true })
mkdirSync(join(dist, 'feeds'), { recursive: true })
writeFileSync(join(dist, 'follow.html'), followPage(PROJECTS))
writeFileSync(join(dist, followDataPath.slice(1)), JSON.stringify(followData(PROJECTS)))
const feedFiles = atomFeeds(PROJECTS)
for (const feed of feedFiles) writeFileSync(join(dist, feed.path.slice(1)), feed.xml)


writeFileSync(
  join(dist, 'sitemap.xml'),
  sitemapXml(PROJECTS, [...staticPaths(PROJECTS), ...tPages.map((p) => p.path), ...kbPages.map((p) => p.path), leaderboardPath, vandeBharatPath, airportsPath, budgetPath, highwaysPath, pincodePath, nearMePath, countdownPath, appPath, searchPath, quizPath, portsPath, powerPath, openDataPath, followPath, ...cPages.map((p) => p.path), embedPath, ...trPages.map((p) => p.path), ...skpPages.map((p) => p.path)]),
)
writeFileSync(join(dist, 'robots.txt'), robotsTxt())
writePagesRedirects(dist)

console.log(
  `prerender: ${PROJECTS.length} map links, ${CITIES.length} city pages, ${PROJECTS.length + CITIES.length + 1} preview images, ${reminders} calendar reminders, ` +
    `${PROJECTS.length} project pages, ${states.length} state pages, directory, timeline, accountability, data, leaderboard, countdown, quiz, app (service worker, offline page), ${tPages.length} transit pages from ${feeds.length} official feeds, ${kbPages.length} Kya badla pages, Vande Bharat tracker, airports page, budget page, highways page, search (${searchIndex.length} entries: ${JSON.stringify(searchCounts)}), ${cPages.length} city comparison pages, ports page, power and water page, ${openFiles.length} open data files, ${eCards.length} embed cards, follow page and ${feedFiles.length} feeds, ${trPages.length} translated pages, ${skpPages.length} Station ke paas pages, pin code page and ${pinGroups.size} pin files, sitemap and robots.txt`,
)
