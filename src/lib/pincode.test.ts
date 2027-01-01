import { describe, expect, it } from 'vitest'
import { NAV } from './staticPages'
import {
  METRO_MAX_KM,
  PINCODE_JS,
  PINS,
  PlaceIndex,
  airports,
  answerFor,
  metroStations,
  pinFiles,
  pincodePage,
  projectsNear,
  railStations,
  type PinFile,
  type PinRow,
} from './pincode'

const idx = () => ({ metro: new PlaceIndex(metroStations()), rail: new PlaceIndex(railStations()), air: new PlaceIndex(airports(), 2) })

// Two real places, picked by hand for the test: Ambur town and Connaught Place.
const AMBUR: PinRow = ['635802', 12.7904, 78.7166, 'Tirupathur', 'Tamil Nadu', 9, 9]
const CP: PinRow = ['110001', 28.6315, 77.2167, 'New Delhi', 'Delhi', 20, 18]
const NOWHERE: PinRow = ['799999', null, null, 'Somewhere', 'Tripura', 1, 0]

describe('Mera pin code', () => {
  it('has places to search from OpenStreetMap and Station ke paas', () => {
    expect(railStations().length).toBeGreaterThan(7000)
    expect(airports().length).toBeGreaterThan(100)
    expect(metroStations().length).toBe(919)
    for (const a of airports()) expect(a.extra).toMatch(/^[A-Z]{3}$/)
  })

  it('finds the same nearest station as a full scan', () => {
    const rail = railStations()
    const index = new PlaceIndex(rail)
    for (const pt of [[12.79, 78.72], [28.63, 77.22], [22.57, 88.36], [34.08, 74.8], [8.5, 76.95]] as [number, number][]) {
      const quick = index.nearest(pt)!
      let best = Infinity
      for (const p of rail) {
        const d = Math.hypot(p.lat - pt[0], (p.lon - pt[1]) * Math.cos((pt[0] * Math.PI) / 180)) * 111.2
        best = Math.min(best, d)
      }
      expect(Math.abs(quick.km - best)).toBeLessThan(0.5)
    }
  })

  it('names no metro far from one, but a railway station and an airport', () => {
    const a = answerFor(AMBUR, idx())
    expect(a.m).toBeUndefined()
    expect(a.r?.[0]).toMatch(/Ambur/i)
    expect(a.r?.[2]).toBeLessThan(5)
    expect(a.a).toBeDefined()
  })

  it('finds a metro station in central Delhi', () => {
    const a = answerFor(CP, idx())
    expect(a.m).toBeDefined()
    expect(a.m![2]).toBeLessThan(2)
    expect(a.m![2]).toBeLessThanOrEqual(METRO_MAX_KM)
  })

  it('lists only projects not yet fully open, nearest first', () => {
    const near = projectsNear([12.79, 78.72])
    expect(near.some((n) => n.project.id === 'bengaluru-chennai-expressway')).toBe(true)
    for (const n of near) expect(n.project.status).not.toBe('Operational')
    for (let i = 1; i < near.length; i++) expect(near[i].km).toBeGreaterThanOrEqual(near[i - 1].km)
  })

  it('says nothing about distance when India Post lists no location', () => {
    const a = answerFor(NOWHERE, idx())
    expect(a.ll).toBeNull()
    expect(a.r).toBeUndefined()
    expect(a.p).toBeUndefined()
  })

  it('groups pin codes by their first three digits', () => {
    const file: PinFile = { ...PINS, pins: [AMBUR, CP, ['110002', 28.64, 77.24, 'Central Delhi', 'Delhi', 5, 5]] }
    const groups = pinFiles(file)
    expect([...groups.keys()].sort()).toEqual(['110', '635'])
    expect(Object.keys(groups.get('110')!).sort()).toEqual(['110001', '110002'])
  })

  it('page credits India Post and OpenStreetMap, carries the signature, and is in the menu', () => {
    const html = pincodePage()
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('India Post')
    expect(html).toContain('GODL-India')
    expect(html).toContain('OpenStreetMap contributors')
    expect(html).toContain('Aaj aur kal, ek jagah')
    expect(NAV.some(([h]) => h === '/pincode')).toBe(true)
    expect(PINCODE_JS).not.toMatch(/api-key|data\.gov\.in/)
  })

  it('the saved pin code file never holds an API key field', () => {
    expect(Object.keys(PINS)).not.toContain('apiKey')
    expect(JSON.stringify(PINS).toLowerCase()).not.toContain('api-key')
  })
})
