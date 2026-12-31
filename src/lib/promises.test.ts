import { describe, expect, it } from 'vitest'
import { PROMISES } from '../data/promises'
import { PROJECTS } from '../data/projects'
import { delayLabel, formatDelaysShareText, formatMonths, isAtLeast, monthsLate, promiseRows } from './promises'

describe('monthsLate', () => {
  it('counts whole months between two exact months', () => {
    expect(monthsLate({ promised: '2024-12', now: '2026-04' })).toBe(16)
  })

  it('never overstates: year-only promise counts from December, year-only now from January', () => {
    expect(monthsLate({ promised: '2020', now: '2026-11' })).toBe(71)
    expect(monthsLate({ promised: '2023-12', now: '2029' })).toBe(61)
  })

  it('is never negative', () => {
    expect(monthsLate({ promised: '2027-06', now: '2027-01' })).toBe(0)
  })
})

describe('labels', () => {
  it('formats years and months', () => {
    expect(formatMonths(16)).toBe('1 yr 4 mo')
    expect(formatMonths(24)).toBe('2 yrs')
    expect(formatMonths(5)).toBe('5 mo')
  })

  it('says "at least" for targets and year-only dates, not for exact openings', () => {
    const ganga = PROMISES.find((p) => p.projectId === 'ganga-expressway')!
    expect(isAtLeast(ganga)).toBe(false)
    expect(delayLabel(ganga)).toBe('1 yr 4 mo late')
    const mahsr = PROMISES.find((p) => p.projectId === 'mahsr')!
    expect(delayLabel(mahsr)).toBe('At least 5 yrs 1 mo late')
  })
})

describe('data', () => {
  it('every entry points to a real project and cites https sources for both dates', () => {
    const ids = new Set(PROJECTS.map((p) => p.id))
    for (const entry of PROMISES) {
      expect(ids.has(entry.projectId)).toBe(true)
      expect(entry.promisedSource.url).toMatch(/^https:\/\//)
      expect(entry.nowSource.url).toMatch(/^https:\/\//)
      expect(entry.promised).toMatch(/^\d{4}(-(0[1-9]|1[0-2]))?$/)
      expect(entry.now).toMatch(/^\d{4}(-(0[1-9]|1[0-2]))?$/)
    }
  })

  it('opened entries match a project that is open or partly open', () => {
    for (const entry of PROMISES.filter((e) => e.nowKind === 'opened')) {
      const p = PROJECTS.find((x) => x.id === entry.projectId)!
      expect(['Operational', 'Partially Open']).toContain(p.status)
    }
  })

  it('rows sort longest delay first and share text links back', () => {
    const rows = promiseRows(PROJECTS)
    expect(rows.length).toBe(PROMISES.length)
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].months).toBeGreaterThanOrEqual(rows[i].months)
    expect(formatDelaysShareText(rows, 'https://bharatbuild.darshancalendar.workers.dev/')).toContain('https://bharatbuild.darshancalendar.workers.dev/')
  })
})
