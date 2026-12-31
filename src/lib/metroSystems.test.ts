import { describe, expect, it } from 'vitest'
import { METRO_SYSTEMS } from '../data/metroSystems'
import { metroSystemCard, transitCities, transitPages, transitSearchIndex } from './transitPages'

describe('every running metro', () => {
  it('covers 21 metro cities plus Namo Bharat, with unique ids', () => {
    const cities = new Set(METRO_SYSTEMS.filter((m) => m.kind === 'metro').map((m) => m.city))
    expect(cities.size).toBe(21)
    expect(METRO_SYSTEMS.some((m) => m.kind === 'rapid-rail')).toBe(true)
    expect(new Set(METRO_SYSTEMS.map((m) => m.id)).size).toBe(METRO_SYSTEMS.length)
  })

  it('links only to https pages', () => {
    for (const m of METRO_SYSTEMS) {
      for (const u of [m.website, m.timingsPage, m.termsUrl, ...m.lines.map((l) => l.source), ...(m.systemFacts ?? []).map((f) => f.source)]) {
        if (u) expect(u, m.id).toMatch(/^https:\/\//)
      }
    }
  })

  it('gives every metro city its own transit page', () => {
    const paths = new Set(transitPages([], '2026-12-31').map((p) => p.path))
    for (const m of METRO_SYSTEMS) expect(paths.has(`/transit/${m.city}`), m.city).toBe(true)
  })

  it('never shows a clock time for a system whose timetable is not open', () => {
    for (const m of METRO_SYSTEMS.filter((x) => !x.feedId)) {
      const html = metroSystemCard(m, false)
      expect(html, m.id).not.toMatch(/\b\d{1,2}:\d{2}\b/)
    }
  })

  it('puts each system and its named lines in search', () => {
    const idx = transitSearchIndex([])
    for (const m of METRO_SYSTEMS) expect(idx.some((e) => e.n === m.system), m.id).toBe(true)
    expect(idx.some((e) => e.n.startsWith('Red Line'))).toBe(true)
  })

  it('keeps cities with lines ahead of note-only cities in the list', () => {
    const order = transitCities([]).map((c) => c.id)
    expect(order.indexOf('chennai')).toBeLessThan(order.indexOf('patna'))
  })
})
