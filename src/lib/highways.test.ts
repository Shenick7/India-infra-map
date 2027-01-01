import { describe, expect, it } from 'vitest'
import {
  HW_NOT_PUBLISHED,
  HW_SOURCES,
  NH_FEE_PLAZAS,
  NH_LENGTH_BY_STATE,
  NH_LENGTH_PIB,
  NH_LENGTH_TOTAL,
  OSM_TOLL_BOOTHS,
  type Figure,
} from '../data/highways'
import { PROJECTS } from '../data/projects'
import { expresswayProjects, highwaysPage, reconcileStates } from './highwaysPages'

const FIGURES: Figure[] = [NH_LENGTH_TOTAL, NH_LENGTH_PIB, NH_FEE_PLAZAS, OSM_TOLL_BOOTHS]
const OFFICIAL_HOSTS = ['nhai.gov.in', 'pib.gov.in', 'sansad.in', 'eparlib.sansad.in', 'rsdoc.nic.in', 'morth.nic.in', 'data.gov.in']

describe('Highway sources', () => {
  it('uses https for every source, official hosts for official ones', () => {
    for (const s of Object.values(HW_SOURCES)) {
      const url = new URL(s.url)
      expect(url.protocol).toBe('https:')
      if (s.official) expect(OFFICIAL_HOSTS).toContain(url.hostname)
      else expect(url.hostname).toBe('www.openstreetmap.org')
      expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('gives every figure a listed source and an as-of date', () => {
    for (const f of FIGURES) {
      expect(HW_SOURCES[f.source], f.label).toBeDefined()
      expect(f.asOf).toMatch(/^\d{4}-\d{2}(-\d{2})?$/)
      expect(f.value).toBeGreaterThan(0)
    }
  })

  it('keeps the OpenStreetMap count apart from official figures', () => {
    expect(HW_SOURCES[OSM_TOLL_BOOTHS.source].official).toBe(false)
    for (const f of [NH_LENGTH_TOTAL, NH_LENGTH_PIB, NH_FEE_PLAZAS]) expect(HW_SOURCES[f.source].official).toBe(true)
  })
})

describe('State-wise NH length', () => {
  it('has one row per state or UT, no duplicates, positive lengths', () => {
    const names = NH_LENGTH_BY_STATE.map(([s]) => s)
    expect(new Set(names).size).toBe(names.length)
    for (const [, km] of NH_LENGTH_BY_STATE) expect(km).toBeGreaterThan(0)
  })

  it('compares the state rows with the printed total and flags any gap instead of forcing it', () => {
    const r = reconcileStates()
    expect(r.sum).toBe(NH_LENGTH_BY_STATE.reduce((n, [, km]) => n + km, 0))
    // NHAI's file prints 146,587 km but its rows add to 146,585 km: shown as published, flagged.
    expect(Math.abs(r.difference)).toBeLessThan(10)
    const html = highwaysPage()
    if (r.matches) expect(html).toContain('add up exactly')
    else expect(html).toContain(`difference of ${Math.abs(r.difference).toLocaleString('en-IN')} km`)
  })

  it('flags a mismatch when rows and total differ', () => {
    expect(reconcileStates([['A', 10], ['B', 5]], 16)).toMatchObject({ sum: 15, difference: 1, matches: false })
    expect(reconcileStates([['A', 10], ['B', 5]], 15).matches).toBe(true)
  })
})

describe('Highways page', () => {
  const html = highwaysPage()

  it('carries the signature and both sides', () => {
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('Aaj aur kal, ek jagah')
    expect(html).toContain('id="aaj"')
    expect(html).toContain('id="kal"')
  })

  it('links every source and says what is not published', () => {
    for (const s of Object.values(HW_SOURCES)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
    expect(html).toContain('OpenStreetMap contributors')
    expect(html).toContain('ODbL')
    expect(HW_NOT_PUBLISHED.length).toBeGreaterThan(0)
    expect(html).toContain('Not published officially')
  })

  it('lists every expressway from the tracker with a link to its page', () => {
    const xw = expresswayProjects()
    expect(xw.length).toBe(PROJECTS.filter((p) => p.category === 'expressway').length)
    expect(xw.length).toBeGreaterThan(0)
    for (const p of xw) expect(html).toContain(`href="/projects/${p.id}"`)
  })

  it('shows the headline figures', () => {
    expect(html).toContain(NH_LENGTH_TOTAL.value.toLocaleString('en-IN'))
    expect(html).toContain(NH_FEE_PLAZAS.value.toLocaleString('en-IN'))
  })
})
