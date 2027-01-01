import { describe, expect, it } from 'vitest'
import { parseCsv } from '../../scripts/transit/gtfs'
import { BUDGET_COLUMNS, BUDGET_LINES, GOV_TOTALS, MINISTRIES } from '../data/budget'
import { EDITIONS } from '../data/kyaBadla'
import { METRO_LENGTH } from '../data/metroLength'
import { METRO_SYSTEMS } from '../data/metroSystems'
import { PROJECTS } from '../data/projects'
import { TRANSIT_FEEDS } from '../data/transitSources'
import type { CompiledFeed } from '../data/transitTypes'
import { VB_LAUNCHES } from '../data/vandeBharat'
import { costChange, delayInfo, recordFor, timelineEvents } from './insights'
import { CSV_BOM, INCLUDE_BUDGET_CSV, OPEN_DATA_CREDIT, csvCell, fileCsv, filePath, openDataFiles, openDataPage, openDataReadme, toCsv } from './openData'
import { SITE_URL } from './share'
import type { LoadedFeed } from './transitPages'

const kochiFeed: LoadedFeed = {
  source: TRANSIT_FEEDS.find((f) => f.id === 'kochi-metro')!,
  data: {
    v: 1,
    id: 'kochi-metro',
    compiledFrom: '2026-12-31T06:35:17.962Z',
    source: { fetchedAt: '2026-12-31T06:32:41.544Z' },
    files: [],
    feedInfo: null,
    agencies: [],
    services: [],
    validity: { start: null, end: null },
    exactTimes: true,
    routes: [],
    stops: [
      { id: 'S1', name: 'Alpha', lat: 9.95, lon: 76.35, wheelchair: '1', names: { ml: 'ആൽഫ' }, raw: {} },
      { id: 'S2', name: '=Beta, "Jn"', lat: 9.96, lon: 76.34, raw: {} },
    ],
    fares: { attributes: [], rules: [], rulesTotal: 0 },
  } as CompiledFeed,
}

const files = openDataFiles(PROJECTS, [kochiFeed])
const byName = (name: string) => {
  const f = files.find((x) => x.name === name)
  if (!f) throw new Error(`missing ${name}`)
  return f
}
const parsed = (name: string) => parseCsv(fileCsv(byName(name)))

describe('CSV writing', () => {
  it('quotes commas, quotes and line breaks as RFC 4180 says', () => {
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell('line one\nline two')).toBe('"line one\nline two"')
    expect(csvCell('cr\r\nlf')).toBe('"cr\r\nlf"')
  })

  it('stops a spreadsheet from running text as a formula', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)")
    expect(csvCell('+91 1800')).toBe("'+91 1800")
    expect(csvCell('-5')).toBe("'-5")
    expect(csvCell('@cmd')).toBe("'@cmd")
    expect(csvCell('=HYPERLINK("x","y")')).toBe(`"'=HYPERLINK(""x"",""y"")"`)
    expect(csvCell('a=b')).toBe('a=b')
  })

  it('writes numbers, booleans and blanks plainly', () => {
    expect(csvCell(-12.5)).toBe('-12.5')
    expect(csvCell(281377.32)).toBe('281377.32')
    expect(csvCell(true)).toBe('yes')
    expect(csvCell(false)).toBe('no')
    expect(csvCell(undefined)).toBe('')
    expect(csvCell(null)).toBe('')
    expect(() => csvCell(Number.NaN)).toThrow()
  })

  it('starts with a BOM and a header, ends lines with CRLF, and reads back the same', () => {
    const csv = toCsv(['a', 'b'], [['x, "y"', 2], ['line\nbreak', undefined]])
    expect(csv.startsWith(CSV_BOM + 'a,b\r\n')).toBe(true)
    expect(csv.endsWith('\r\n')).toBe(true)
    const { header, rows } = parseCsv(csv)
    expect(header).toEqual(['a', 'b'])
    expect(rows).toEqual([['x, "y"', '2'], ['line\nbreak', '']])
  })

  it('refuses a row that does not match the header', () => {
    expect(() => toCsv(['a', 'b'], [['only one']])).toThrow()
  })
})

describe('open data files', () => {
  it('has unique file names and a fixed header in every file', () => {
    expect(new Set(files.map((f) => f.name)).size).toBe(files.length)
    for (const f of files) {
      expect(f.name).toMatch(/^[a-z0-9-]+\.csv$/)
      expect(new Set(f.columns).size).toBe(f.columns.length)
      expect(parseCsv(fileCsv(f)).header).toEqual(f.columns)
      expect(parseCsv(fileCsv(f)).rows).toHaveLength(f.rows.length)
      expect(f.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('lists every project exactly once', () => {
    const { header, rows } = parsed('projects.csv')
    const ids = rows.map((r) => r[header.indexOf('id')])
    expect(ids).toHaveLength(PROJECTS.length)
    expect(new Set(ids)).toEqual(new Set(PROJECTS.map((p) => p.id)))
  })

  it('copies project facts from the data modules without changing them', () => {
    const { header, rows } = parsed('projects.csv')
    for (const p of PROJECTS) {
      const row = rows.find((r) => r[0] === p.id)!
      const r = recordFor(p)
      expect(row[header.indexOf('name')]).toBe(p.name)
      expect(row[header.indexOf('last_verified')]).toBe(r.lastVerified)
      expect(row[header.indexOf('source_urls')].split(' | ').filter(Boolean)).toEqual(r.sources.map((s) => s.url))
      expect(row[header.indexOf('page_url')]).toBe(`${SITE_URL}/projects/${p.id}`)
      const approved = r.costs.find((c) => c.kind === 'approved')
      expect(row[header.indexOf('approved_cost_crore')]).toBe(approved ? String(approved.crore) : '')
    }
  })

  it('has as many rows as the data modules', () => {
    expect(byName('project-sources.csv').rows).toHaveLength(PROJECTS.reduce((n, p) => n + recordFor(p).sources.length, 0))
    const t = timelineEvents(PROJECTS)
    expect(byName('timeline.csv').rows).toHaveLength(t.actual.length + t.targets.length)
    expect(byName('delays.csv').rows).toHaveLength(PROJECTS.filter((p) => delayInfo(recordFor(p))).length)
    expect(byName('cost-changes.csv').rows).toHaveLength(PROJECTS.filter((p) => costChange(recordFor(p))).length)
    expect(byName('metro-systems.csv').rows).toHaveLength(METRO_SYSTEMS.length)
    expect(byName('metro-length.csv').rows).toHaveLength(METRO_LENGTH.length)
    expect(byName('vande-bharat-launches.csv').rows).toHaveLength(VB_LAUNCHES.reduce((n, l) => n + l.routes.length, 0))
    expect(byName('kya-badla.csv').rows).toHaveLength(EDITIONS.reduce((n, e) => n + e.items.length, 0))
    const figures = (v: Partial<Record<string, number>>) => BUDGET_COLUMNS.filter((c) => v[c.key] !== undefined).length
    const budgetCount =
      GOV_TOTALS.reduce((n, g) => n + figures(g.values), 0) +
      MINISTRIES.reduce((n, m) => n + figures(m.total) + figures(m.capital), 0) +
      BUDGET_LINES.reduce((n, l) => n + figures(l.values), 0)
    if (INCLUDE_BUDGET_CSV) expect(byName('budget.csv').rows).toHaveLength(budgetCount)
    else expect(files.some((f) => f.name === 'budget.csv')).toBe(false)
    expect(byName('kochi-metro-stops.csv').rows).toHaveLength(kochiFeed.data.stops.length)
  })

  it('never lists a timeline target as something that happened', () => {
    const { header, rows } = parsed('timeline.csv')
    const kinds = new Set(rows.map((r) => r[header.indexOf('kind')]))
    expect([...kinds].every((k) => k === 'happened' || k === 'stated target')).toBe(true)
  })

  it('keeps every source link on https', () => {
    for (const f of files) {
      f.columns.forEach((c, i) => {
        if (!c.endsWith('url') && !c.endsWith('urls') && c !== 'website' && c !== 'timings_page') return
        for (const row of f.rows) {
          const v = row[i]
          if (v === undefined || v === '') continue
          for (const u of String(v).split(' | ')) expect(new URL(u).protocol, `${f.name} ${c}`).toBe('https:')
        }
      })
    }
  })

  it.runIf(INCLUDE_BUDGET_CSV)('cites each budget figure to an indiabudget.gov.in document', () => {
    const { header, rows } = parsed('budget.csv')
    for (const r of rows) expect(new URL(r[header.indexOf('document_url')]).hostname).toBe('www.indiabudget.gov.in')
  })

  it('carries Kochi Metro stops only with KMRL’s attribution, and guards their text', () => {
    const f = byName('kochi-metro-stops.csv')
    expect(f.credit).toContain('Contains data provided by Kochi Metro Rail Limited')
    const csv = fileCsv(f)
    expect(csv).toContain(`"'=Beta, ""Jn"""`)
    expect(openDataFiles(PROJECTS).some((x) => x.name === 'kochi-metro-stops.csv')).toBe(false)
  })
})

describe('open data page', () => {
  const html = openDataPage(files)

  it('lists every file with its row count and a download link', () => {
    for (const f of files) {
      expect(html).toContain(`href="${filePath(f)}"`)
      expect(html).toContain(f.name)
      expect(html).toContain(`<dt>Rows</dt><dd>${f.rows.length.toLocaleString('en-IN')}</dd>`)
    }
  })

  it('carries the signature, licence, citation and Kochi attribution', () => {
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('Khula data')
    expect(html).toContain('CC BY 4.0')
    expect(html).toContain('https://creativecommons.org/licenses/by/4.0/')
    expect(html).toContain(OPEN_DATA_CREDIT)
    expect(html).toContain('Suggested citation')
    expect(html).toContain('Contains data provided by Kochi Metro Rail Limited')
    expect(html).toContain('indiabudget.gov.in')
  })

  it('puts the open data link in the shared footer next to how the data is checked', () => {
    const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'))
    expect(footer).toContain('<a href="/data">How the data is checked</a> · <a href="/open-data">Open data (CSV)</a>')
  })

  it('ships a README with the licence, credit and every file', () => {
    const readme = openDataReadme(files)
    expect(readme).toContain('A Shenick Jain Product')
    expect(readme).toContain('CC BY 4.0')
    expect(readme).toContain('Contains data provided by Kochi Metro Rail Limited')
    for (const f of files) expect(readme).toContain(`${f.name} — ${f.title}`)
  })
})
