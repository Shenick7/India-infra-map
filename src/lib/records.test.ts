import { describe, expect, it } from 'vitest'
import { PROJECTS, headlineCost } from '../data/projects'
import { RECORDS } from '../data/records'
import { DATA_AS_OF } from './insights'

const DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/
const DAY = /^\d{4}-\d{2}-\d{2}$/
const OFFICIAL_HOSTS = [
  'pib.gov.in',
  'sansad.in',
  'www.pib.gov.in',
  'static.pib.gov.in',
  'www.pmindia.gov.in',
  'newsonair.gov.in',
  'www.newsonair.gov.in',
  'upeida.up.gov.in',
  'www.jica.go.jp',
  'nhsrcl.in',
  'msrdc.in',
  'www.msrdc.in',
  'nhai.gov.in',
  'www.nhai.gov.in',
  'mmrda.maharashtra.gov.in',
  'www.mmrda.maharashtra.gov.in',
  'english.bmrc.co.in',
  'chennaimetrorail.org',
  'www.mmrcl.com',
  'mmrcl.com',
  'www.gujaratmetrorail.com',
  'www.upmetrorail.com',
  'upmetrorail.com',
  'www.miagoaairport.com',
  'miagoaairport.com',
]

describe('verification records', () => {
  it('has exactly one record per project and no orphans', () => {
    expect(Object.keys(RECORDS).sort()).toEqual(PROJECTS.map((p) => p.id).sort())
  })

  for (const project of PROJECTS) {
    const record = RECORDS[project.id]
    describe(project.id, () => {
      it('has an authority, sources, a verified date and limitations list', () => {
        expect(record.authority.length).toBeGreaterThan(2)
        expect(record.sources.length).toBeGreaterThan(0)
        expect(record.lastVerified).toMatch(DAY)
        expect(record.lastVerified <= DATA_AS_OF).toBe(true)
        expect(Array.isArray(record.limitations)).toBe(true)
      })

      it('uses unique source ids, https links and valid dates', () => {
        const ids = record.sources.map((s) => s.id)
        expect(new Set(ids).size).toBe(ids.length)
        for (const source of record.sources) {
          expect(source.url).toMatch(/^https:\/\/[^\s]+$/)
          expect(source.published).toMatch(DAY)
          expect(source.published <= DATA_AS_OF).toBe(true)
          expect(source.label.length).toBeGreaterThan(3)
          expect(source.publisher.length).toBeGreaterThan(1)
        }
      })

      it('marks only government, broadcaster or lender hosts as official', () => {
        for (const source of record.sources.filter((s) => s.official)) {
          expect(OFFICIAL_HOSTS, source.url).toContain(new URL(source.url).hostname)
        }
      })

      it('points every cost, milestone, target and reason at a listed source', () => {
        const ids = new Set(record.sources.map((s) => s.id))
        for (const cost of record.costs) {
          expect(ids.has(cost.source), `cost ${cost.crore}`).toBe(true)
          expect(cost.crore).toBeGreaterThan(0)
        }
        for (const m of record.milestones) {
          expect(ids.has(m.source), m.label).toBe(true)
          expect(m.date).toMatch(DATE)
        }
        for (const target of [record.originalTarget, record.latestTarget]) {
          if (!target) continue
          expect(ids.has(target.source)).toBe(true)
          expect(target.stated).toMatch(DAY)
          expect(target.year).toBeGreaterThan(2000)
        }
        if (record.delayReason) expect(ids.has(record.delayReason.source)).toBe(true)
        if (record.travelTime.source) expect(ids.has(record.travelTime.source)).toBe(true)
      })

      it('never dates an actual event after the review date', () => {
        for (const m of record.milestones.filter((x) => x.kind === 'actual')) {
          expect(m.date.slice(0, m.date.length) <= DATA_AS_OF, m.label).toBe(true)
        }
      })

      it('orders the original target before the latest one', () => {
        if (record.originalTarget && record.latestTarget) {
          expect(record.originalTarget.stated <= record.latestTarget.stated).toBe(true)
        }
      })

      it('needs an official source for a high-confidence rating', () => {
        if (record.confidence === 'high') expect(record.sources.some((s) => s.official)).toBe(true)
      })

      it('keeps map status and stage consistent', () => {
        const allowed: Record<string, string[]> = {
          Operational: ['operational'],
          'Partially Open': ['partially-operational'],
          'Under Construction': ['under-construction'],
          Planned: ['proposed', 'approved', 'tendering', 'cancelled'],
        }
        expect(allowed[project.status]).toContain(record.stage)
      })

      it('shows the headline cost from the record and nothing else', () => {
        expect(project.estimatedCostCrore).toBe(headlineCost(record.costs))
      })

      it('only shows journey times that are labelled', () => {
        expect(['official', 'reported', 'estimate']).toContain(record.travelTime.basis)
        if (record.travelTime.basis !== 'estimate') expect(record.travelTime.source).toBeTruthy()
      })
    })
  }

  it('lists map-facing sources from the record', () => {
    for (const project of PROJECTS) {
      expect(project.sources?.map((s) => s.url)).toEqual(RECORDS[project.id].sources.map((s) => s.url))
    }
  })
})

describe('headlineCost', () => {
  it('prefers the latest revised figure, then approved, then reported', () => {
    expect(headlineCost([])).toBeNull()
    expect(
      headlineCost([
        { crore: 10, kind: 'approved', note: '', source: 'a' },
        { crore: 12, kind: 'revised', note: '', source: 'a' },
        { crore: 15, kind: 'revised', note: '', source: 'a' },
      ]),
    ).toBe(15)
    expect(headlineCost([{ crore: 9, kind: 'reported', note: '', source: 'a' }, { crore: 8, kind: 'approved', note: '', source: 'a' }])).toBe(8)
    expect(headlineCost([{ crore: 9, kind: 'reported', note: '', source: 'a' }])).toBe(9)
  })

  it('never shows a one-section or programme-wide figure as the project cost', () => {
    expect(headlineCost([{ crore: 63246, kind: 'approved', note: '', source: 'a', partialScope: true }])).toBeNull()
    expect(PROJECTS.find((p) => p.id === 'chennai-c3')!.estimatedCostCrore).toBeNull()
  })
})
