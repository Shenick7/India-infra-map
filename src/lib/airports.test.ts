import { describe, expect, it } from 'vitest'
import {
  AAI_LIST,
  AAI_MOVEMENTS,
  AAI_PASSENGERS,
  AAI_STATES,
  AAI_SUMMARY,
  AIRPORTS,
  AIRPORT_SOURCES,
  KAL_AIRPORTS,
  NOT_ON_AAI_LIST,
  TRAFFIC_TO_LIST,
  airportState,
  listedAirport,
  stateName,
} from '../data/airports'
import { PROJECTS } from '../data/projects'
import { buildAirports, checkTotals, englishName, parseAnnexure, parseStates, parseSummary, rowNumbers, sameAirport, totalsByState } from './aaiTraffic'
import { airportsPage, displayName, headline, inr, yoy } from './airportsPage'

const SAMPLE = `                                          अनुलग्नक-III क ANNEXURE-III A
अंर्ररतष्ट्रीय एयरपोर्त स INTERNATIONAL AIRPORTS
              1 अमृतसर AMRITSAR                      100        90     11.1%        700       650      7.7%
              2 अयोध्या AYODHYA                        0         0         -          0         0         -
योग Total                                              100        90     11.1%        700       650      7.7%
संयुक्त उधम एयरपोर्त स JV INTERNATIONAL AIRPORTS
              1 झदल्ली (यू र्ी) DELHI (DIAL)               50        40     25.0%        300       200     50.0%
योग Total                                               50        40     25.0%        300       200     50.0%
कुल योग Grand Total                                     150       130     15.4%       1000       850     17.6%
                                          अनुलग्नक-III ख ANNEXURE-III B
घरे लू एयरपोर्त स DOMESTIC AIRPORTS
             54 पठानकोर् PATHANKOT                                   -                                  -
             50 मुरादाबाद MORADABAD                    0         0   #DIV/0!         45        21    114.3%
योग Total                                                0         0       -           45        21    114.3%
कुल योग Grand Total                                      0         0       -           45        21    114.3%
                                          अनुलग्नक-III ग ANNEXURE-III C
संयुक्त उधम एयरपोर्त स JV INTERNATIONAL AIRPORTS
              1 झदल्ली DELHI                              50        40     25.0%        300       200     50.0%
योग Total                                               50        40     25.0%        300       200     50.0%
कुल योग Grand Total                                      50        40     25.0%        300       200     50.0%
`

describe('reading AAI annexure text', () => {
  it('takes the English name from a mixed Hindi and English label', () => {
    expect(englishName('झदल्ली (यू र्ी) DELHI (DIAL)')).toBe('DELHI (DIAL)')
    expect(englishName('आइजोल (लेंगपु ई) AIZAWL(LENGPUI)')).toBe('AIZAWL(LENGPUI)')
    expect(englishName('गोवा GOA (DABOLIM)')).toBe('GOA (DABOLIM)')
    expect(englishName('केवल हिंदी')).toBe('')
  })

  it('reads the six cells of a row, empty rows and spreadsheet errors', () => {
    expect(rowNumbers('6750934  7060493  -4.4%  49934595  53379721  -6.5%')).toEqual({ month: 6750934, monthPrev: 7060493, ytd: 49934595, ytdPrev: 53379721 })
    expect(rowNumbers('0  0  #DIV/0!  45  21  114.3%')).toEqual({ month: 0, monthPrev: 0, ytd: 45, ytdPrev: 21 })
    expect(rowNumbers('-    -')).toEqual({ month: null, monthPrev: null, ytd: null, ytdPrev: null })
    expect(rowNumbers('2026  2025')).toBeNull()
  })

  it('parses parts, groups and totals, and the totals add up', () => {
    const parts = parseAnnexure(SAMPLE)
    expect(parts.map((p) => p.part)).toEqual(['intl', 'dom', 'total'])
    expect(parts[0].rows.map((r) => `${r.group}:${r.name}`)).toEqual(['aai-intl:AMRITSAR', 'aai-intl:AYODHYA', 'jv-intl:DELHI (DIAL)'])
    expect(parts[1].rows.find((r) => r.name === 'PATHANKOT')?.month).toBeNull()
    for (const p of parts) expect(checkTotals(p)).toEqual([])
    const broken = parseAnnexure(SAMPLE.replace('100        90     11.1%        700', '101        90     11.1%        700'))
    expect(checkTotals(broken[0]).length).toBeGreaterThan(0)
  })

  it('matches an airport across parts even when AAI drops the operator', () => {
    expect(sameAirport('DELHI (DIAL)', 'DELHI')).toBe(true)
    expect(sameAirport('DELHI', 'KOCHI')).toBe(false)
    const parts = parseAnnexure(SAMPLE)
    const [delhi] = buildAirports(parts, parts)
    expect(delhi.name).toBe('DELHI')
    expect(delhi.passengers).toMatchObject({ total: 50, intl: 50, totalPrev: 40, ytd: 300 })
  })

  it('reads a state row whose name wraps around its numbers', () => {
    const text = `   1 असम ASSAM                  136   4528   4664   11414   684662   696076   1.0  2.0  3.0
            दादरा DADRA AND NAGAR HAVELI AND DAMAN AND
          8                               0      430    430       0    10198    10198   0.0  0.0  0.0
            DIU
Total                             136   4958   5094   11414   694860   706274
`
    const s = parseStates(text)
    expect(s.rows.map((r) => r.name)).toEqual(['ASSAM', 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU'])
    expect(s.rows[1].passengers.total).toBe(10198)
    expect(s.total.passengers.total).toBe(706274)
  })

  it('reads the summary headline', () => {
    const s = parseSummary('During the month of November 2026, all operational airports (taken together) handled 237.72\nthousand aircraft movements (excluding General Aviation Movements), 35.13 million passengers\nand 360.83 thousand tonnes of freight.')
    expect(s).toEqual({ month: 'November 2026', movementsThousand: 237.72, passengersMillion: 35.13, freightThousandTonnes: 360.83 })
  })
})

describe('AAI November 2026 files', () => {
  it('every airport row adds up to AAI’s group and grand totals', () => {
    for (const p of [...AAI_PASSENGERS, ...AAI_MOVEMENTS]) expect(checkTotals(p)).toEqual([])
    expect(AAI_PASSENGERS.map((p) => p.part)).toEqual(['intl', 'dom', 'total'])
    expect(AAI_MOVEMENTS.map((p) => p.part)).toEqual(['intl', 'dom', 'total'])
  })

  it('agrees with the summary, the state table and itself', () => {
    const pax = AAI_PASSENGERS.find((p) => p.part === 'total')!.grandTotal
    const mov = AAI_MOVEMENTS.find((p) => p.part === 'total')!.grandTotal
    expect(pax.month).toBe(35129863)
    expect(mov.month).toBe(237726)
    // The summary rounds or cuts to two decimals, so allow one hundredth either way.
    expect(Math.abs(pax.month / 1e6 - AAI_SUMMARY.passengersMillion)).toBeLessThan(0.01)
    expect(Math.abs(mov.month / 1e3 - AAI_SUMMARY.movementsThousand)).toBeLessThan(0.01)
    expect(AAI_STATES.total.passengers.total).toBe(pax.month)
    expect(AAI_STATES.total.movements.total).toBe(mov.month)
    const intl = AAI_PASSENGERS.find((p) => p.part === 'intl')!.grandTotal.month
    const dom = AAI_PASSENGERS.find((p) => p.part === 'dom')!.grandTotal.month
    expect(intl + dom).toBe(pax.month)
  })

  it('each airport’s total is its international plus domestic', () => {
    for (const a of AIRPORTS) {
      if (a.passengers.total === null) continue
      expect((a.passengers.intl ?? 0) + (a.passengers.dom ?? 0)).toBe(a.passengers.total)
      if (a.movements.total !== null) expect((a.movements.intl ?? 0) + (a.movements.dom ?? 0)).toBe(a.movements.total)
    }
  })

  it('places every airport in a state, and every state matches AAI’s state table exactly', () => {
    const { states, unplaced } = totalsByState(AIRPORTS, airportState)
    expect(unplaced).toEqual([])
    expect(AAI_STATES.rows.length).toBe(35)
    for (const r of AAI_STATES.rows) {
      const t = states.get(stateName(r.name))
      expect(t, r.name).toBeTruthy()
      expect(t!.passengers, r.name).toBe(r.passengers.total)
      expect(t!.movements, r.name).toBe(r.movements.total)
    }
    // A state missing from AAI's table may only appear with no traffic at all.
    const inTable = new Set(AAI_STATES.rows.map((r) => stateName(r.name)))
    for (const [s, t] of states) if (!inTable.has(s)) expect(t.passengers + t.movements, s).toBe(0)
  })

  it('matches each airport to at most one entry on AAI’s list, and only by a name AAI uses', () => {
    const seen = new Map<string, string>()
    for (const a of AIRPORTS) {
      const l = listedAirport(a.name)
      if (!l) {
        expect(NOT_ON_AAI_LIST[a.name], a.name).toBeTruthy()
        continue
      }
      expect(seen.get(l.name), `${a.name} and ${seen.get(l.name)} both match ${l.name}`).toBeUndefined()
      seen.set(l.name, a.name)
      expect(NOT_ON_AAI_LIST[a.name], a.name).toBeUndefined()
    }
    for (const target of Object.values(TRAFFIC_TO_LIST)) expect(AAI_LIST.some((l) => l.name.toUpperCase() === target), target).toBe(true)
  })

  it('reads AAI’s airport list', () => {
    expect(AAI_LIST.length).toBe(132)
    expect(AAI_LIST.filter((a) => a.operational).length).toBe(112)
    expect(new Set(AAI_LIST.map((a) => a.sno)).size).toBe(AAI_LIST.length)
  })

  it('uses only AAI’s own https addresses', () => {
    for (const s of Object.values(AIRPORT_SOURCES)) {
      const u = new URL(s.url)
      expect(u.protocol).toBe('https:')
      expect(u.hostname.endsWith('.aai.aero.in') || u.hostname === 'aai.aero.in').toBe(true)
    }
  })

  it('links kal airports to projects that exist and to rows AAI prints', () => {
    for (const k of KAL_AIRPORTS) {
      expect(PROJECTS.find((p) => p.id === k.projectId)?.category).toBe('airport')
      if (k.aaiName) expect(AIRPORTS.some((a) => a.name === k.aaiName)).toBe(true)
    }
    const tracked = PROJECTS.filter((p) => p.category === 'airport').map((p) => p.id)
    expect(KAL_AIRPORTS.map((k) => k.projectId).sort()).toEqual([...tracked].sort())
  })
})

describe('airports page', () => {
  const html = airportsPage()
  it('shows the headline figures and every airport', () => {
    const h = headline()
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('Aaj aur kal, ek jagah')
    expect(html).toContain(inr(h.passengers))
    expect(html).toContain('3,51,29,863')
    expect((html.match(/<tr data-q=/g) ?? []).length).toBe(AIRPORTS.length + AAI_STATES.rows.length)
    expect(html).toContain('aria-current="page"')
    for (const k of KAL_AIRPORTS) expect(html).toContain(`/projects/${k.projectId}`)
  })

  it('says Not publicly verified where AAI left cells empty', () => {
    const blank = AIRPORTS.filter((a) => a.passengers.total === null).length + AIRPORTS.filter((a) => a.movements.total === null).length
    // Every empty cell, plus the licence note.
    expect((html.match(/Not publicly verified/g) ?? []).length).toBeGreaterThanOrEqual(blank + 1)
  })

  it('matches AAI’s printed change for all India', () => {
    const h = headline()
    expect(yoy(h.passengers, h.passengersPrev)).toBe(-7.4)
    expect(yoy(h.movements, h.movementsPrev)).toBe(-6.2)
    expect(yoy(5, 0)).toBeNull()
  })

  it('keeps operator short forms in names', () => {
    expect(displayName('DELHI (DIAL)')).toBe('Delhi (DIAL)')
    expect(displayName('NASIK (HAL OZAR)')).toBe('Nasik (HAL Ozar)')
    expect(displayName('AIZAWL(LENGPUI)')).toBe('Aizawl(Lengpui)')
  })
})
