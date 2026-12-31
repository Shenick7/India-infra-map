import { describe, expect, it } from 'vitest'
import { compileFeed, isoDate, parseCsv, parseTime, simplify } from '../../scripts/transit/gtfs'
import { TRANSIT_FEEDS, TRANSIT_GAPS } from '../data/transitSources'
import {
  byHour,
  clock,
  daysLabel,
  feedState,
  linePath,
  projectsNearPoints,
  stopPath,
  timeAt,
  transitPages,
  transitSearchIndex,
  type LoadedFeed,
} from './transitPages'

const texts = new Map<string, string>([
  ['agency.txt', 'agency_id,agency_name,agency_url,agency_timezone\nA,Test Metro,https://example.org,Asia/Kolkata\n'],
  ['routes.txt', 'route_id,route_short_name,route_long_name,route_type,route_color\nR1,Red,"Red Line, North",1,E11D48\n'],
  [
    'stops.txt',
    'stop_id,stop_name,stop_lat,stop_lon,zone_id\nS1,Alpha,9.95,76.35,Z1\nS2,Beta,9.96,76.34,Z2\nS3,Gamma,9.97,76.33,Z3\n',
  ],
  ['calendar.txt', 'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nWK,1,1,1,1,1,1,0,20240101,20251231\n'],
  ['calendar_dates.txt', 'service_id,date,exception_type\nWK,20250126,2\n'],
  ['trips.txt', 'route_id,service_id,trip_id,direction_id\nR1,WK,T1,0\nR1,WK,T2,0\nR1,WK,T3,0\n'],
  [
    'stop_times.txt',
    [
      'trip_id,arrival_time,departure_time,stop_id,stop_sequence',
      'T1,06:00:00,06:00:00,S1,1',
      'T1,06:03:00,06:03:30,S2,2',
      'T1,06:07:00,06:07:00,S3,3',
      // T2 listed out of order and with different timings: must stay exact.
      'T2,24:12:00,24:12:00,S2,2',
      'T2,24:10:00,24:10:00,S1,1',
      'T2,24:15:00,24:15:00,S3,3',
      // T3 has a blank time at S2, which must stay blank.
      'T3,07:00:00,07:00:00,S1,1',
      'T3,,,S2,2',
      'T3,07:07:00,07:07:00,S3,3',
    ].join('\n'),
  ],
  ['frequencies.txt', 'trip_id,start_time,end_time,headway_secs,exact_times\nT3,07:00:00,09:00:00,600,0\n'],
  ['fare_attributes.txt', 'fare_id,price,currency_type,payment_method,transfers\nF1,10.0,INR,1,\n'],
  ['fare_rules.txt', 'fare_id,origin_id,destination_id\nF1,Z1,Z2\n'],
  ['translations.txt', 'table_name,field_name,language,translation,record_id\nstops,stop_name,ml,ആൽഫ,S1\n'],
])

const feed = compileFeed({
  id: 'kochi-metro',
  texts,
  source: { fetchedAt: '2026-12-31T00:00:00Z', sha256: 'abc' },
  compiledAt: '2026-12-31T00:00:00Z',
})

describe('GTFS parsing', () => {
  it('parses quoted CSV fields, BOM and CRLF', () => {
    const { header, rows } = parseCsv('\ufeffa,b\r\n"x, ""y""",2\r\n')
    expect(header).toEqual(['a', 'b'])
    expect(rows).toEqual([['x, "y"', '2']])
  })
  it('keeps times past midnight and rejects blanks', () => {
    expect(parseTime('25:10:05')).toBe(25 * 3600 + 605)
    expect(parseTime(' 6:05:00 ')).toBe(6 * 3600 + 300)
    expect(parseTime('')).toBeNull()
    expect(isoDate('20251231')).toBe('2025-12-31')
  })
  it('simplifies a straight line to its ends', () => {
    expect(simplify([[0, 0], [0.5, 0.5], [1, 1]], 0.0001)).toEqual([[0, 0], [1, 1]])
  })
})

describe('compileFeed', () => {
  const pattern = feed.routes[0].patterns[0]
  it('copies route, calendar and validity as published', () => {
    expect(feed.routes[0].longName).toBe('Red Line, North')
    expect(feed.services[0].days).toEqual([true, true, true, true, true, true, false])
    expect(feed.services[0].removed).toEqual(['2025-01-26'])
    expect(feed.validity).toEqual({ start: '2024-01-01', end: '2025-12-31' })
    expect(feed.exactTimes).toBe(true)
  })
  it('keeps every train exact at every station, including after midnight', () => {
    const times = pattern.trips.map((t) => timeAt(pattern, t, 1))
    expect(times).toEqual([6 * 3600 + 210, null, 24 * 3600 + 720])
    expect(pattern.trips.map((t) => t.start)).toEqual([6 * 3600, 7 * 3600, 24 * 3600 + 600])
  })
  it('leaves a blank time blank instead of filling it in', () => {
    const t3 = pattern.trips.find((t) => t.id === 'T3')
    expect(t3?.offsets?.[1]).toBeNull()
  })
  it('keeps frequency windows as the operator states them', () => {
    expect(pattern.trips.find((t) => t.id === 'T3')?.freq).toEqual([{ start: 25200, end: 32400, headway: 600, exact: false }])
  })
  it('adds stop name translations without changing the raw record', () => {
    const alpha = feed.stops.find((s) => s.id === 'S1')
    expect(alpha?.names).toEqual({ ml: 'ആൽഫ' })
    expect(alpha?.raw.stop_name).toBe('Alpha')
  })
})

describe('transit pages', () => {
  const lf: LoadedFeed = { source: TRANSIT_FEEDS.find((f) => f.id === 'kochi-metro')!, data: feed }
  const pages = transitPages([lf], '2026-12-31')
  it('labels an expired timetable as old', () => {
    expect(feedState(feed, '2026-12-31')).toBe('expired')
    expect(feedState(feed, '2025-06-01')).toBe('current')
    const line = pages.find((p) => p.path === linePath('kochi-metro', feed.routes[0]))
    expect(line?.html).toContain('Old timetable.')
  })
  it('credits the operator with its exact attribution and the Shenick Jain line', () => {
    const line = pages.find((p) => p.path === linePath('kochi-metro', feed.routes[0]))!
    expect(line.html).toContain('Contains data provided by Kochi Metro Rail Limited')
    expect(line.html).toContain('A Shenick Jain Product')
  })
  it('shows stations with a departure board that has no blank-time trains', () => {
    const beta = feed.stops.find((s) => s.id === 'S2')!
    const page = pages.find((p) => p.path === stopPath('kochi-metro', beta))!
    expect(page.html).toContain('1 trip passes without a published time here.')
    const alpha = pages.find((p) => p.path === stopPath('kochi-metro', feed.stops.find((s) => s.id === 'S1')!))!
    expect(alpha.html).toContain('About every 10 min from 07:00 to 09:00')
  })
  it('gives every page a unique path and covers gap cities', () => {
    expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length)
    for (const g of TRANSIT_GAPS.filter((x) => x.city !== 'india')) expect(pages.some((p) => p.path === `/transit/${g.city}`)).toBe(true)
  })
  it('indexes lines and stations for search', () => {
    const idx = transitSearchIndex([lf])
    expect(idx.some((e) => e.n.startsWith('Alpha') && e.u.startsWith('/transit/kochi-metro/stop/'))).toBe(true)
  })
  it('groups board minutes by hour, keeping after-midnight separate', () => {
    expect(byHour([6 * 3600 + 300, 6 * 3600 + 60, 24 * 3600 + 120])).toEqual([
      ['06', ['01', '05']],
      ['00+', ['02']],
    ])
    expect(clock(24 * 3600 + 120)).toBe('00:02 (after midnight)')
    expect(daysLabel([true, true, true, true, true, true, false])).toBe('Mon–Sat')
    expect(daysLabel([false, false, false, false, false, false, true])).toBe('Sun')
  })
  it('finds tracked projects near a point and none in the sea', () => {
    expect(projectsNearPoints([[10.0, 76.3]], 3).some((n) => n.project.id === 'kochi-phase-2')).toBe(true)
    expect(projectsNearPoints([[0, 0]], 3)).toEqual([])
  })
})
