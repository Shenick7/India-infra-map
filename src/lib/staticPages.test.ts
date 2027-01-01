import { describe, expect, it } from 'vitest'
import { CITIES } from '../data/cities'
import { PROJECTS } from '../data/projects'
import { applyHead, HOME_META, sitemapXml } from './pages'
import { GOOGLE_SITE_VERIFICATION, SITE_URL } from './site'
import {
  accountabilityPage,
  cityMapFallback,
  dataPage,
  directoryPage,
  esc,
  mapFallback,
  projectPage,
  statePage,
  staticPaths,
  statesIndexPage,
  statusBadge,
  timelinePage,
} from './staticPages'

function text(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
}

describe('static pages', () => {
  it('escapes HTML in data', () => {
    expect(esc('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  })

  it('shows status with words, not colour alone', () => {
    for (const s of ['Operational', 'Partially Open', 'Under Construction', 'Planned'] as const) {
      expect(text(statusBadge(s))).toContain(s)
    }
  })

  it('lists every project in the directory with a link to its page', () => {
    const html = directoryPage(PROJECTS)
    for (const p of PROJECTS) expect(html).toContain(`href="/projects/${p.id}"`)
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/projects" />`)
    expect(html).toContain('never sent or stored')
  })

  it('writes a complete project page with sources and honest gaps', () => {
    for (const p of PROJECTS) {
      const html = projectPage(p)
      expect(html, p.id).toContain(`<h1>${esc(p.name)}</h1>`)
      expect(html, p.id).toContain('Districts served')
      expect(html, p.id).toContain('Not publicly verified')
      expect(html, p.id).toContain('Indicative sketch, not a surveyed alignment')
      expect(html, p.id).toContain(`/projects/${p.id}`)
      for (const s of p.sources ?? []) expect(html, p.id).toContain(esc(s.url))
    }
  })

  it('never shows an estimated completion percentage', () => {
    for (const p of PROJECTS.filter((x) => x.completionPct === null)) {
      expect(projectPage(p)).not.toMatch(/<dd>\d{1,2}%<\/dd>/)
    }
  })

  it('warns that proposed or unbuilt projects are not open in the calculator', () => {
    const planned = PROJECTS.find((p) => p.status === 'Planned')!
    expect(projectPage(planned)).toContain('This project is not open yet')
    const open = PROJECTS.find((p) => p.status === 'Operational')!
    expect(projectPage(open)).not.toContain('This project is not open yet')
  })

  it('labels estimated journey times as estimates', () => {
    const mahsr = PROJECTS.find((p) => p.id === 'mahsr')!
    expect(projectPage(mahsr)).toContain('Bharat Build estimate, not an official figure')
    const ganga = PROJECTS.find((p) => p.id === 'ganga-expressway')!
    expect(projectPage(ganga)).toContain('Official figure')
  })

  it('explains coverage limits on state pages instead of ranking', () => {
    expect(statesIndexPage(PROJECTS)).toContain('No ranking is implied')
    expect(statePage(PROJECTS, 'Tamil Nadu')).toContain('Tamil Nadu: tracked infrastructure')
  })

  it('separates timeline events from targets', () => {
    const html = timelinePage(PROJECTS)
    expect(html).toContain('What happened')
    expect(html).toContain('Stated targets (projections, not events)')
  })

  it('does not imply wrongdoing on the accountability page', () => {
    expect(accountabilityPage(PROJECTS)).toContain('does not by itself indicate corruption')
  })

  it('publishes the source inventory and completeness table', () => {
    const html = dataPage(PROJECTS)
    expect(html).toContain('Data completeness')
    expect(html).toContain('Source inventory')
  })

  it('gives map pages readable fallback content', () => {
    const html = mapFallback(PROJECTS, PROJECTS[0])
    expect(html).toContain(PROJECTS[0].name)
    expect(html).toContain(PROJECTS[0].status)
    expect(html).toContain(PROJECTS[0].expectedOpening)
    expect(html).toContain('href="/projects"')
    expect(html).toContain('Official source:')
  })

  it('gives city map pages the city name and ranked nearby projects', () => {
    const city = CITIES.find((item) => item.id === 'chennai')!
    const nearby = PROJECTS.filter((project) => project.keyCities.includes('Chennai'))
    const html = cityMapFallback(city, nearby)
    expect(html).toContain('Infrastructure projects near Chennai')
    expect(html).toContain('<ol>')
    expect(html).toContain(nearby[0].name)
  })

  it('puts static pages in the sitemap and leaves out map deep links', () => {
    const xml = sitemapXml(PROJECTS, staticPaths(PROJECTS))
    expect(xml).toContain(`<loc>${SITE_URL}/projects/mahsr</loc>`)
    expect(xml).toContain(`<loc>${SITE_URL}/states/tamil-nadu</loc>`)
    expect(xml).not.toContain('/p/mahsr')
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
    expect(new Set(locs).size).toBe(locs.length)
  })

  it('keeps both Google verification tags and the Pages origin on the homepage', () => {
    const template = `<!doctype html><html><head>
    <meta name="google-site-verification" content="${GOOGLE_SITE_VERIFICATION[0]}" />
    <meta name="google-site-verification" content="${GOOGLE_SITE_VERIFICATION[1]}" />
    <!-- seo:start -->
    <!-- seo:end -->
    </head></html>`
    const html = applyHead(template, HOME_META)
    for (const token of GOOGLE_SITE_VERIFICATION) {
      expect(html).toContain(`<meta name="google-site-verification" content="${token}" />`)
    }
    expect(SITE_URL).toBe('https://bharatbuild-site.pages.dev')
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/" />`)
    expect(html).not.toContain('bharatbuild.pages.dev')
    expect(html).not.toContain('darshancalendar')
    expect(html).not.toContain('workers.dev')
  })
})
