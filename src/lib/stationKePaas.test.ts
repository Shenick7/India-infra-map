import { describe, expect, it } from 'vitest'
import { METRO_SYSTEMS } from '../data/metroSystems'
import {
  CAP_PER_KIND,
  KIND_ORDER,
  RADIUS_M,
  buildStationNearby,
  classifyPlace,
  distanceM,
  groupByKind,
  matchName,
  nearbyFor,
  nearestCity,
  osmUrl,
  pickStations,
  roundM,
  stationVerdict,
  type CityCentre,
  type NearbyPlace,
  type OsmElement,
  type RawPlace,
  type StationNearbyFile,
} from '../data/stationNearbyRules'
import { searchText, stationKePaasCityPage, stationKePaasCityPath, stationKePaasIndexPage, stationKePaasPages, stationKePaasPath } from './stationKePaas'
import { transitCities } from './transitPages'
import rawFile from '../data/stationNearby.json?raw'

const FILE = JSON.parse(rawFile) as StationNearbyFile

const CENTRES: CityCentre[] = [
  { city: 'delhi', cityName: 'Delhi', near: [28.6139, 77.209] },
  { city: 'noida', cityName: 'Noida', near: [28.5355, 77.391] },
]

const node = (id: number, lat: number, lon: number, tags: Record<string, string>): OsmElement => ({ type: 'node', id, lat, lon, tags })

describe('distance', () => {
  it('is zero for the same point and symmetric', () => {
    expect(distanceM([28.6, 77.2], [28.6, 77.2])).toBe(0)
    expect(distanceM([28.6, 77.2], [28.61, 77.21])).toBeCloseTo(distanceM([28.61, 77.21], [28.6, 77.2]), 6)
  })

  it('matches a known length: 0.001° of latitude is about 111 m', () => {
    expect(distanceM([12.9, 77.6], [12.901, 77.6])).toBeGreaterThan(110)
    expect(distanceM([12.9, 77.6], [12.901, 77.6])).toBeLessThan(112)
  })

  it('shrinks east–west steps with latitude', () => {
    expect(distanceM([28, 77], [28, 77.001])).toBeLessThan(distanceM([9, 77], [9, 77.001]))
  })

  it('rounds to 10 m', () => {
    expect(roundM(234)).toBe(230)
    expect(roundM(235)).toBe(240)
    expect(roundM(4)).toBe(0)
  })
})

describe('places', () => {
  it('classifies the kinds the query fetched and ignores others', () => {
    expect(classifyPlace({ amenity: 'hospital' })).toBe('hospital')
    expect(classifyPlace({ amenity: 'place_of_worship', religion: 'hindu' })).toBe('worship')
    expect(classifyPlace({ shop: 'mall' })).toBe('shopping')
    expect(classifyPlace({ amenity: 'marketplace' })).toBe('shopping')
    expect(classifyPlace({ railway: 'station', train: 'yes' })).toBe('rail')
    expect(classifyPlace({ railway: 'station', train: 'yes', subway: 'yes' })).toBeNull()
    expect(classifyPlace({ historic: 'fort' })).toBe('heritage')
    expect(classifyPlace({ amenity: 'restaurant' })).toBeNull()
  })

  it('keeps places within the radius, nearest first, capped per kind with the rest counted', () => {
    const st: [number, number] = [28.6, 77.2]
    const places: RawPlace[] = Array.from({ length: 8 }, (_, i) => ({ kind: 'hospital', name: `H${i}`, osm: `n${i}`, pt: [28.6 + (i + 1) * 0.0005, 77.2] }))
    places.push({ kind: 'park', name: 'Far park', osm: 'w9', pt: [28.62, 77.2] })
    places.push({ kind: 'police', name: 'Thana', osm: 'n10', pt: [28.6002, 77.2] })
    const { places: out, more } = nearbyFor(st, places, 600, 5)
    const hospitals = out.filter((p) => p.k === 'hospital')
    expect(hospitals.map((p) => p.n)).toEqual(['H0', 'H1', 'H2', 'H3', 'H4'])
    // H5 is 334 m away (within 600 m), H6 390 m, H7 445 m: three more in range, beyond the cap.
    expect(more.hospital).toBe(3)
    expect(out.some((p) => p.n === 'Far park')).toBe(false)
    expect(out.find((p) => p.n === 'Thana')?.m).toBe(20)
    // Kinds come in display order: hospitals before police.
    expect(out.findIndex((p) => p.k === 'hospital')).toBeLessThan(out.findIndex((p) => p.k === 'police'))
  })

  it('shows a place mapped twice (point and outline) once', () => {
    const places: RawPlace[] = [
      { kind: 'hospital', name: 'City Hospital', osm: 'n1', pt: [28.601, 77.2] },
      { kind: 'hospital', name: 'City Hospital', osm: 'w2', pt: [28.6011, 77.2] },
    ]
    expect(nearbyFor([28.6, 77.2], places).places).toHaveLength(1)
  })

  it('groups by kind in display order, nearest first within a kind', () => {
    const list: NearbyPlace[] = [
      { k: 'park', n: 'P', m: 100, osm: 'w1' },
      { k: 'hospital', n: 'B', m: 300, osm: 'n2' },
      { k: 'hospital', n: 'A', m: 50, osm: 'n3' },
    ]
    const g = groupByKind(list)
    expect(g.map(([k]) => k)).toEqual(['hospital', 'park'])
    expect(g[0][1].map((p) => p.n)).toEqual(['A', 'B'])
  })

  it('links every OSM object to its page', () => {
    expect(osmUrl('n12')).toBe('https://www.openstreetmap.org/node/12')
    expect(osmUrl('w34')).toBe('https://www.openstreetmap.org/way/34')
    expect(osmUrl('r56')).toBe('https://www.openstreetmap.org/relation/56')
  })
})

describe('stations', () => {
  it('leaves out stations mapped as under construction, proposed, unnamed, monorail or off the list', () => {
    expect(stationVerdict({ railway: 'station', name: 'A', station: 'subway' }).keep).toBe(true)
    expect(stationVerdict({ railway: 'station', name: 'A', construction: 'station' }).keep).toBe(false)
    expect(stationVerdict({ railway: 'proposed', name: 'A', 'proposed:railway': 'station' }).keep).toBe(false)
    expect(stationVerdict({ railway: 'station' }).keep).toBe(false)
    expect(stationVerdict({ railway: 'station', name: 'A', station: 'monorail' }).keep).toBe(false)
    expect(stationVerdict({ railway: 'station', name: 'A', network: 'Thane  Ring Metro' }).keep).toBe(false)
  })

  it('normalises names for matching duplicates', () => {
    expect(matchName('Dahisar (East) [Line 7]')).toBe(matchName('Dahisar (East) [Line 2]'))
    expect(matchName('Kukatpally Metro')).toBe(matchName('Kukatpally'))
    expect(matchName('Alwarpet Metro Station')).toBe('alwarpet')
  })

  it('finds the nearest city centre only within range', () => {
    expect(nearestCity([28.62, 77.21], CENTRES)).toBe('delhi')
    expect(nearestCity([28.54, 77.39], CENTRES)).toBe('noida')
    expect(nearestCity([13.08, 80.27], CENTRES)).toBeNull()
  })

  it('uses the network tag first, then the nearest tagged station, and drops entrances and twins', () => {
    const els: OsmElement[] = [
      node(1, 28.57, 77.32, { railway: 'station', name: 'Sector 18', network: 'Noida Metro' }),
      node(2, 28.5701, 77.3201, { railway: 'station', name: 'Sector 18 entrance' }), // ~15 m: entrance
      node(3, 28.575, 77.33, { railway: 'station', name: 'Untagged Stop' }), // ~1.1 km from a Noida station
      node(4, 28.64, 77.22, { railway: 'station', name: 'Rajiv Chowk', network: 'Delhi Metro' }),
      node(5, 28.6401, 77.2202, { railway: 'station', name: 'Rajiv Chowk', network: 'Delhi Metro' }), // same name, 20 m
      node(6, 28.7, 77.1, { railway: 'station', name: 'Building', construction: 'station', network: 'Delhi Metro' }),
    ]
    const { stations, excluded } = pickStations(els, CENTRES)
    const byName = Object.fromEntries(stations.map((s) => [s.tags.name, s.city]))
    expect(byName).toEqual({ 'Sector 18': 'noida', 'Untagged Stop': 'noida', 'Rajiv Chowk': 'delhi' })
    expect(excluded.reduce((n, e) => n + e.count, 0)).toBe(3)
  })

  it('builds a file that joins places to stations and skips station objects as places', () => {
    const stationsRaw = { osm3s: { timestamp_osm_base: '2026-12-31T09:21:07Z' }, elements: [node(1, 28.64, 77.22, { railway: 'station', name: 'Rajiv Chowk', network: 'Delhi Metro' })] }
    const nearRaw = {
      elements: [
        node(10, 28.641, 77.22, { amenity: 'police', name: 'Connaught Place Police Station' }),
        node(1, 28.64, 77.22, { railway: 'station', train: 'yes', name: 'Rajiv Chowk' }),
      ],
    }
    const f = buildStationNearby(stationsRaw, nearRaw, CENTRES, '2026-12-31')
    expect(f.cities).toHaveLength(1)
    expect(f.cities[0].stations[0].places).toEqual([{ k: 'police', n: 'Connaught Place Police Station', m: 110, osm: 'n10' }])
    expect(f.osmBase).toBe('2026-12-31T09:21:07Z')
  })
})

describe('the committed data file', () => {
  const cityIds = new Set(METRO_SYSTEMS.map((m) => m.city))
  const transitIds = new Set(transitCities([]).map((c) => c.id))

  it('uses only the Transit side’s city slugs, each once', () => {
    const ids = FILE.cities.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(cityIds.has(id)).toBe(true)
      expect(transitIds.has(id)).toBe(true)
    }
    expect(FILE.cities.length).toBeGreaterThanOrEqual(15)
  })

  it('keeps every place within the radius, the cap and the known kinds', () => {
    expect(FILE.radiusM).toBe(RADIUS_M)
    expect(FILE.capPerKind).toBe(CAP_PER_KIND)
    for (const c of FILE.cities)
      for (const s of c.stations) {
        expect(s.name.length).toBeGreaterThan(0)
        expect(s.osm).toMatch(/^[nwr]\d+$/)
        for (const p of s.places) {
          expect(KIND_ORDER).toContain(p.k)
          expect(p.m).toBeLessThanOrEqual(RADIUS_M)
          expect(p.m % 10).toBe(0)
          expect(p.osm).toMatch(/^[nwr]\d+$/)
        }
        for (const k of KIND_ORDER) expect(s.places.filter((p) => p.k === k).length).toBeLessThanOrEqual(CAP_PER_KIND)
      }
  })

  it('records the OSM data date and licence', () => {
    expect(FILE.osmBase).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(FILE.licence).toMatch(/ODbL/)
  })
})

describe('pages', () => {
  it('makes an index and one page per city with unique paths', () => {
    const pages = stationKePaasPages(FILE)
    expect(pages[0].path).toBe(stationKePaasPath)
    expect(pages).toHaveLength(FILE.cities.length + 1)
    expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length)
  })

  it('credits OpenStreetMap, states the ODbL and the date on every page', () => {
    for (const page of stationKePaasPages(FILE)) {
      expect(page.html).toContain('© OpenStreetMap contributors')
      expect(page.html).toContain('https://www.openstreetmap.org/copyright')
      expect(page.html).toContain('Open Database License (ODbL)')
      expect(page.html).toContain('may be incomplete')
      expect(page.html).toContain('Aaj aur kal, ek jagah')
      expect(page.html).toContain('A Shenick Jain Product')
      expect(page.html).toContain('31 Dec 2026')
    }
  })

  it('links each city page to its transit page and the index to every city page', () => {
    const index = stationKePaasIndexPage(FILE)
    for (const c of FILE.cities) {
      expect(index).toContain(`href="${stationKePaasCityPath(c.id)}"`)
      const html = stationKePaasCityPage(c, FILE)
      expect(html).toContain(`href="/transit/${c.id}"`)
      expect(html).toContain('data-filter="skp-table"')
      expect((html.match(/<tr id="st-/g) ?? []).length).toBe(c.stations.length)
    }
  })

  it('says distances are straight lines', () => {
    expect(stationKePaasCityPage(FILE.cities[0], FILE)).toContain('straight line')
  })

  it('builds the search text from station and place names in lower case', () => {
    const t = searchText({ osm: 'n1', name: 'Rajiv Chowk', network: 'Delhi Metro', lat: 0, lon: 0, places: [{ k: 'park', n: 'Central Park', m: 100, osm: 'w1' }] })
    expect(t).toBe('rajiv chowk delhi metro central park')
  })

  it('keeps each city page a reasonable size', () => {
    for (const c of FILE.cities) expect(stationKePaasCityPage(c, FILE).length).toBeLessThan(900_000)
  })
})
