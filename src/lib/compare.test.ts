import { describe, expect, it } from 'vitest'
import { METRO_BUILDING } from '../data/metroBuilding'
import { buildingKm, compareCities, comparePages, nextOpening, pairPath, runningKmCell, sourcedCost } from './comparePages'

describe('Shehar vs shehar', () => {
  const cities = compareCities([])
  const pages = comparePages([])

  it('has one page per unordered pair plus the index', () => {
    const n = cities.length
    expect(pages.length).toBe(1 + (n * (n - 1)) / 2)
    expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length)
  })

  it('gives each pair one address whatever the order', () => {
    expect(pairPath('mumbai', 'delhi')).toBe('/compare/delhi-vs-mumbai')
    expect(pairPath('delhi', 'mumbai')).toBe('/compare/delhi-vs-mumbai')
  })

  it('maps every Lok Sabha row to a city on the page', () => {
    const ids = new Set(cities.map((c) => c.id))
    for (const row of METRO_BUILDING) expect(ids.has(row.city), row.city).toBe(true)
  })

  it('adds the Lok Sabha lengths exactly, the sum of all 30 annexure rows', () => {
    expect(METRO_BUILDING).toHaveLength(30)
    expect(buildingKm(METRO_BUILDING)).toBeCloseTo(886.014, 3)
    const pune = cities.find((c) => c.id === 'pune')!
    expect(buildingKm(pune.building)).toBeCloseTo(23.2 + 4.4 + 5.464 + 12.75 + 31.63, 3)
  })

  it('shows running km exactly as the Ministry printed it', () => {
    const blr = cities.find((c) => c.id === 'bengaluru')!
    expect(runningKmCell(blr)).toContain('103.6 km')
    expect(runningKmCell(cities.find((c) => c.id === 'gurugram')!)).toContain('Delhi and NCR figure')
  })

  it('only adds sourced costs and says how many projects have one', () => {
    for (const c of cities) {
      const s = sourcedCost(c.coming)
      expect(s.withCost).toBeLessThanOrEqual(s.total)
      expect(s.crore).toBe(c.coming.reduce((n, p) => n + (p.estimatedCostCrore ?? 0), 0))
    }
  })

  it('picks the soonest dated target and never an undated one', () => {
    for (const c of cities) {
      const p = nextOpening(c.coming)
      if (p) {
        expect(p.openingYear).not.toBeNull()
        for (const q of c.coming) if (q.openingYear !== null) expect(p.openingYear!).toBeLessThanOrEqual(q.openingYear)
      }
    }
  })

  it('names no winner and carries the signature and motto', () => {
    const page = pages.find((p) => p.path === '/compare/delhi-vs-mumbai')!
    expect(page).toBeTruthy()
    expect(page.html).toContain('A Shenick Jain Product')
    expect(page.html).toContain('Aaj aur kal, ek jagah')
    expect(page.html).not.toMatch(/winner\b(?! *[.;:])/i)
    expect(page.html.toLowerCase()).not.toContain('wins')
    expect(page.html).toContain('Lok Sabha unstarred question 1943')
  })
})
