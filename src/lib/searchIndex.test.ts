import { quizPath } from './quiz'
import { pincodePath } from './pincode'
import { nearMePath } from './nearMe'
import { highwaysPath } from './highwaysPages'
import { embedPath } from './embedPages'
import { comparePath } from './comparePages'
import { describe, expect, it } from 'vitest'
import { CITIES } from '../data/cities'
import { PROJECTS } from '../data/projects'
import { TRANSIT_FEEDS } from '../data/transitSources'
import type { CompiledFeed } from '../data/transitTypes'
import { budgetPath } from './budget'
import { kyaBadlaPages } from './kyaBadla'
import { leaderboardPath } from './leaderboard'
import { countdownPath } from './openingCountdown'
import { SEARCH_JS, buildSearchIndex, cityPath, countByKind, rankSearch, searchPage, searchPath } from './searchIndex'
import { NAV, directoryPath, staticPaths, statePath } from './staticPages'
import { transitPages, transitSearchIndex, type LoadedFeed } from './transitPages'
import { vandeBharatPath } from './vandeBharatPage'
import { airportsPath } from './airportsPage'

const compiled = import.meta.glob<CompiledFeed>('../data/transit/*.json', { eager: true, import: 'default' })
const feeds: LoadedFeed[] = TRANSIT_FEEDS.flatMap((source) => {
  const data = compiled[`../data/transit/${source.id}.json`]
  return data ? [{ source, data }] : []
})
const today = '2027-01-01'
const index = buildSearchIndex({ projects: PROJECTS, transit: transitSearchIndex(feeds) })

/** Every path scripts/prerender.ts writes an HTML page for. */
function writtenPaths(): Set<string> {
  return new Set([
    '/',
    ...PROJECTS.map((p) => `/p/${p.id}`),
    ...CITIES.map(cityPath),
    ...staticPaths(PROJECTS),
    ...transitPages(feeds, today).map((p) => p.path),
    ...kyaBadlaPages().map((p) => p.path),
    leaderboardPath,
    countdownPath,
    vandeBharatPath,
    airportsPath,
    budgetPath,
    searchPath,
    comparePath,
    quizPath,
    embedPath,
    highwaysPath,
    pincodePath,
    nearMePath,
  ])
}

function text(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

describe('search everything', () => {
  it('indexes every project and every state', () => {
    const urls = new Set(index.map((e) => e.u))
    for (const p of PROJECTS) expect(urls.has(directoryPath(p))).toBe(true)
    for (const s of new Set(PROJECTS.flatMap((p) => p.states))) expect(index.some((e) => e.k === 's' && e.n === s && e.u === statePath(s))).toBe(true)
    const counts = countByKind(index)
    expect(counts.p + counts.a).toBe(PROJECTS.length)
    expect(counts.a).toBe(PROJECTS.filter((p) => p.category === 'airport').length)
  })

  it('puts the city page first for a city name or its other name', () => {
    for (const city of CITIES) {
      expect(rankSearch(index, city.name)[0].u).toBe(cityPath(city))
      expect(rankSearch(index, city.name.toUpperCase())[0].u).toBe(cityPath(city))
    }
    expect(rankSearch(index, 'bangalore')[0].u).toBe('/city/bengaluru')
  })

  it('links only to pages the build writes', () => {
    const written = writtenPaths()
    for (const href of NAV.map(([h]) => h)) expect(written.has(href)).toBe(true)
    const missing = [...new Set(index.map((e) => e.u))].filter((u) => !written.has(u))
    expect(missing).toEqual([])
  })

  it('returns nothing for an empty query', () => {
    expect(rankSearch(index, '')).toEqual([])
    expect(rankSearch(index, '   ')).toEqual([])
  })

  it('needs every word, ignores case and finds Hindi names in the data', () => {
    const hi = index.find((e) => e.k === 't' && /[\u0900-\u097f]/.test(e.n))
    if (feeds.length) expect(hi).toBeDefined()
    if (hi) {
      const word = hi.n.split(' · ').find((w) => /[\u0900-\u097f]/.test(w)) as string
      expect(rankSearch(index, word)).toContain(hi)
    }
    expect(rankSearch(index, 'zzqx no such place')).toEqual([])
    const airport = PROJECTS.find((p) => p.category === 'airport')
    if (airport) expect(rankSearch(index, airport.name.toLowerCase(), 'a')[0].u).toBe(directoryPath(airport))
  })

  it('invents nothing: names come from the data', () => {
    const names = new Set([
      ...PROJECTS.map((p) => p.name),
      ...CITIES.map((c) => c.name),
      ...PROJECTS.flatMap((p) => p.states),
      ...transitSearchIndex(feeds).map((e) => e.n),
      ...NAV.map(([, l]) => l),
    ])
    for (const e of index.filter((x) => x.k !== 'v')) expect(names.has(e.n)).toBe(true)
  })

  it('carries the site look, the motto and an accessible form', () => {
    const html = searchPage(index)
    const t = text(html)
    expect(t).toContain('Bharat Build — A Shenick Jain Product')
    expect(t).toContain('Aaj aur kal, ek jagah')
    expect(t).toContain('Pin codes are coming.')
    expect(html).toMatch(/<label[^>]*>Search Bharat Build <input type="search"/)
    expect(html).toContain('aria-live="polite"')
    expect(html).not.toMatch(/\son[a-z]+=/)
    expect(html).not.toMatch(/<script(?![^>]*(type="application\/json"|src="\/static\.js"))/)
    expect(html).not.toContain('class="head-search"')
  })

  it('embeds the same matcher in the browser script', () => {
    expect(SEARCH_JS).toContain('var rank=')
    const run = new Function('idx', 'q', `var rank=${rankSearch.toString()};return rank(idx,q)`) as (i: typeof index, q: string) => typeof index
    expect(run(index, 'Bengaluru')[0].u).toBe('/city/bengaluru')
  })
})
