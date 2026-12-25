/**
 * Runs after `vite build`. Writes static share pages and preview images so every
 * project and city link shows its own title and picture on WhatsApp, X and Google.
 * Output is plain static files: nothing runs on the server.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { CITIES } from '../src/data/cities'
import { PROJECTS } from '../src/data/projects'
import { cityCardSvg, homeCardSvg, OG_SIZE, projectCardSvg } from '../src/lib/card'
import { projectsNearCity } from '../src/lib/filters'
import { buildIcs, icsPath, milestoneFor } from '../src/lib/ics'
import { applyHead, cityMeta, HOME_META, projectMeta, robotsTxt, sitemapXml } from '../src/lib/pages'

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

writeFileSync(join(dist, 'index.html'), applyHead(template, HOME_META))
png(homeCardSvg(PROJECTS, OG_SIZE), join(dist, 'og', 'home.png'))

let reminders = 0
for (const project of PROJECTS) {
  writeFileSync(join(dist, 'p', `${project.id}.html`), applyHead(template, projectMeta(project)))
  png(projectCardSvg(project, PROJECTS, OG_SIZE), join(dist, 'og', 'p', `${project.id}.png`))
  const milestone = milestoneFor(project.id)
  if (milestone && project.status !== 'Operational') {
    writeFileSync(join(dist, icsPath(project.id).slice(1)), buildIcs(project, milestone))
    reminders += 1
  }
}

for (const city of CITIES) {
  writeFileSync(join(dist, 'city', `${city.id}.html`), applyHead(template, cityMeta(city, PROJECTS)))
  png(
    cityCardSvg(city, projectsNearCity(PROJECTS, city.id), PROJECTS, OG_SIZE),
    join(dist, 'og', 'city', `${city.id}.png`),
  )
}

writeFileSync(join(dist, 'sitemap.xml'), sitemapXml(PROJECTS))
writeFileSync(join(dist, 'robots.txt'), robotsTxt())

console.log(
  `prerender: ${PROJECTS.length} project pages, ${CITIES.length} city pages, ${PROJECTS.length + CITIES.length + 1} preview images, ${reminders} calendar reminders, sitemap and robots.txt`,
)
