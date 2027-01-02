import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { METRO_LENGTH } from '../data/metroLength'
import { comingForCity, embedCards, embedCities, embedIndexPage, embedSnippet } from './embedPages'
import { SITE_URL } from './share'
import { transitCities } from './transitPages'

describe('Embed cards', () => {
  const cards = embedCards([])
  const cities = embedCities([])

  it('has one card per transit city (not All India) and one per project', () => {
    const transit = transitCities([]).filter((c) => c.id !== 'india')
    expect(cities.map((c) => c.id)).toEqual(transit.map((c) => c.id))
    expect(cards.length).toBe(transit.length + PROJECTS.length)
    for (const c of transit) expect(cards.some((p) => p.path === `/embed/city/${c.id}`), c.id).toBe(true)
    for (const p of PROJECTS) expect(cards.some((c) => c.path === `/embed/project/${p.id}`), p.id).toBe(true)
    expect(cards.some((p) => p.path === '/embed/city/india')).toBe(false)
  })

  it('gives every card its own path', () => {
    expect(new Set(cards.map((c) => c.path)).size).toBe(cards.length)
  })

  it('signs every card, links back once, and stays out of search', () => {
    for (const { path, html } of cards) {
      expect(html, path).toContain('Bharat Build — A Shenick Jain Product')
      expect(html, path).toContain('Aaj aur kal, ek jagah')
      expect(html, path).toContain('<meta name="robots" content="noindex" />')
      expect(html, path).toMatch(new RegExp(`<link rel="canonical" href="${SITE_URL}/(transit|projects)/`))
      const links = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>/g)]
      expect(links.length, path).toBe(1)
      expect(links[0][1].startsWith(`${SITE_URL}/`), path).toBe(true)
      expect(links[0][0]).toContain('target="_blank"')
      expect(links[0][0]).toContain('rel="noopener"')
      expect(html).toContain('See sources on Bharat Build ↗')
    }
  })

  it('loads nothing: no scripts, no third-party URLs', () => {
    for (const { path, html } of cards) {
      expect(html, path).not.toMatch(/<script/i)
      expect(html, path).not.toMatch(/cloudflareinsights|beacon\.min\.js/)
      expect(html, path).not.toMatch(/<img|<link rel="stylesheet"|@import|url\(/i)
      const urls = html.match(/https?:\/\/[^\s"'<)]+/g) ?? []
      for (const u of urls) expect(u.startsWith(SITE_URL), `${path}: ${u}`).toBe(true)
    }
  })

  it('shows running km only as PIB printed it', () => {
    const mumbai = cards.find((c) => c.path === '/embed/city/mumbai')!.html
    expect(mumbai).toContain('120.7 km')
    expect(mumbai).toContain('28 Dec 2026')
    const delhi = cards.find((c) => c.path === '/embed/city/delhi')!.html
    expect(delhi).toContain('418.017 km')
    expect(delhi).toContain('82.15 km')
    const gurugram = cards.find((c) => c.path === '/embed/city/gurugram')!.html
    expect(gurugram).toContain('one Delhi and NCR figure')
    for (const row of METRO_LENGTH) expect(cities.some((c) => c.id === row.transitCity), row.id).toBe(true)
  })

  it('lists coming projects soonest first and never an open one', () => {
    for (const c of cities) {
      const coming = comingForCity(c)
      for (const p of coming) expect(p.status).not.toBe('Operational')
      const years = coming.map((p) => p.openingYear ?? Infinity)
      expect([...years].sort((a, b) => a - b)).toEqual(years)
    }
  })

  it('says when a project cost is not verified and never invents one', () => {
    for (const p of PROJECTS) {
      const html = cards.find((c) => c.path === `/embed/project/${p.id}`)!.html
      if (p.estimatedCostCrore === null) expect(html, p.id).toContain('Not publicly verified')
      expect(html).toContain(p.status)
    }
  })

  it('has an /embed page with a picker, a snippet and a no-JS list of every card', () => {
    const page = embedIndexPage([])
    expect(page).toContain('aria-current="page">Embed</a>')
    expect(page).toContain('id="embed-pick"')
    expect(page).toContain('id="embed-frame"')
    expect(page).toContain(embedSnippet('/embed/city/mumbai', 'Mumbai’s metro, aaj aur kal').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))
    for (const c of cards) expect(page, c.path).toContain(`href="${c.path}"`)
    expect(page).toContain('Free to use')
  })

  it('writes a snippet with the agreed attributes', () => {
    expect(embedSnippet('/embed/city/mumbai', 'Mumbai')).toBe(
      `<iframe src="${SITE_URL}/embed/city/mumbai" width="100%" height="440" style="border:0;max-width:600px" loading="lazy" title="Mumbai"></iframe>`,
    )
  })
})
