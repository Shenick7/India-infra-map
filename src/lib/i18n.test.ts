import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { TRANSIT_FEEDS } from '../data/transitSources'
import type { CompiledFeed } from '../data/transitTypes'
import { formatCroreL, langPath, splitLangPath, translatedPath } from './i18n'
import { recordFor } from './insights'
import { directoryPage, layout, projectPage, statesIndexPage } from './staticPages'
import { translatedPages } from './translatedPages'
import type { LoadedFeed } from './transitPages'
import kochi from '../data/transit/kochi-metro.json'

const kochiSource = TRANSIT_FEEDS.find((s) => s.id === 'kochi-metro')
const feeds: LoadedFeed[] = kochiSource ? [{ source: kochiSource, data: kochi as unknown as CompiledFeed }] : []
const today = '2027-01-01'
const pages = translatedPages(PROJECTS, feeds, today, 'hi')

function text(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
}

/** Rupee figures as written, e.g. "1,08,000" from "₹1,08,000 crore". */
function rupeeFigures(html: string): string[] {
  return [...text(html).matchAll(/₹([\d,.]+)/g)].map((m) => m[1])
}

describe('i18n paths', () => {
  it('maps English paths to Hindi and back', () => {
    expect(langPath('/projects', 'hi')).toBe('/hi/projects')
    expect(langPath('/', 'hi')).toBe('/hi')
    expect(splitLangPath('/hi/states/kerala')).toEqual({ lang: 'hi', enPath: '/states/kerala' })
    expect(splitLangPath('/hi')).toEqual({ lang: 'hi', enPath: '/' })
    expect(splitLangPath('/history')).toEqual({ lang: 'en', enPath: '/history' })
    expect(translatedPath('/transit/kochi', 'hi')).toBeNull()
    expect(translatedPath('/projects/x-y', 'hi')).toBe('/hi/projects/x-y')
  })

  it('changes only the unit word in rupee figures', () => {
    expect(formatCroreL('₹1,08,000 crore', 'hi')).toBe('₹1,08,000 करोड़')
    expect(formatCroreL('₹1.5 lakh crore', 'hi')).toBe('₹1.5 लाख करोड़')
  })
})

describe('Hindi pages', () => {
  it('covers the hub, directory, every project, transit, states, timeline, accountability and data', () => {
    const paths = new Set(pages.map((p) => p.path))
    for (const p of ['/hi', '/hi/projects', '/hi/transit', '/hi/states', '/hi/timeline', '/hi/accountability', '/hi/data']) {
      expect(paths.has(p)).toBe(true)
    }
    for (const p of PROJECTS) expect(paths.has(`/hi/projects/${p.id}`)).toBe(true)
    expect(paths.size).toBe(pages.length)
  })

  it('every Hindi page has lang="hi", the not-yet-checked note, the exact signature and a link to its English page', () => {
    for (const page of pages) {
      const { enPath } = splitLangPath(page.path)
      expect(page.html, page.path).toContain('<html lang="hi">')
      expect(page.html, page.path).toContain('यह अनुवाद अभी किसी हिंदी भाषी ने नहीं जाँचा है')
      expect(page.html, page.path).toContain('A Shenick Jain Product')
      expect(page.html, page.path).not.toMatch(/A Shenick Product/)
      expect(page.html, page.path).toContain('Aaj aur kal, ek jagah')
      expect(page.html, page.path).toContain(`href="${enPath}" hreflang="en"`)
      expect(page.html, page.path).toContain(`hreflang="hi" href="https://`)
    }
  })

  it('keeps project names exactly as published', () => {
    const dir = pages.find((p) => p.path === '/hi/projects')!.html
    for (const p of PROJECTS) expect(dir).toContain(`>${p.name.replace(/&/g, '&amp;')}</a>`)
  })

  it('shows the same rupee figures as the English project page', () => {
    const withCost = PROJECTS.filter((p) => recordFor(p).costs.length > 0)
    expect(withCost.length).toBeGreaterThan(0)
    for (const project of withCost) {
      const hi = pages.find((p) => p.path === `/hi/projects/${project.id}`)!.html
      const enFigures = rupeeFigures(projectPage(project).replace(/<section class="calc"[\s\S]*?<\/section>/, ''))
      expect(rupeeFigures(hi)).toEqual(enFigures)
      expect(enFigures.length).toBeGreaterThan(0)
    }
  })

  it('shows the same counts on the states page', () => {
    const hi = pages.find((p) => p.path === '/hi/states')!.html
    const cells = (html: string) => [...html.matchAll(/<td>([^<]*)<\/td>/g)].map((m) => m[1])
    expect(cells(hi)).toEqual(cells(statesIndexPage(PROJECTS)))
  })
})

describe('English pages', () => {
  const meta = { path: '/projects', title: 'T', description: 'D', image: 'I', imageAlt: 'A' }

  it('lang "en" is the default layout', () => {
    expect(layout({ meta, active: '/projects', body: '<p>x</p>', lang: 'en' })).toBe(layout({ meta, active: '/projects', body: '<p>x</p>' }))
  })

  it('stays English, with a Hindi link and hreflang tags where a Hindi page exists', () => {
    const html = directoryPage(PROJECTS)
    expect(html).toContain('<html lang="en-IN">')
    expect(html).toContain('<a class="lang-switch" href="/hi/projects" hreflang="hi" lang="hi">हिंदी</a>')
    expect(html).toContain('<link rel="alternate" hreflang="hi" href="https://')
    expect(html).toContain('<link rel="alternate" hreflang="x-default"')
    expect(html).not.toContain('i18n-note')
  })

  it('links untranslated English pages to the Hindi hub, without hreflang', () => {
    const html = layout({ meta: { ...meta, path: '/budget' }, active: '/budget', body: '' })
    expect(html).toContain('href="/hi" hreflang="hi"')
    expect(html).not.toContain('rel="alternate"')
  })
})
