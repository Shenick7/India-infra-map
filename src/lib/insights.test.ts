import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import type { ProjectRecord } from '../data/types'
import {
  allStateStats,
  calculateTrip,
  completeness,
  costChange,
  delayInfo,
  eventsPerYear,
  formatCrore,
  formatDate,
  projectsNear,
  recordFor,
  slugify,
  stateStats,
  targetPassed,
  timelineEvents,
} from './insights'

const base: ProjectRecord = {
  authority: 'Test',
  stage: 'under-construction',
  costs: [],
  milestones: [],
  travelTime: { basis: 'estimate' },
  sources: [{ id: 's', label: 'Test source', publisher: 'Test', url: 'https://example.org', published: '2026-01-01', official: false }],
  lastVerified: '2026-12-25',
  confidence: 'low',
  limitations: [],
}

describe('travel calculator', () => {
  it('matches the brief: 8h to 5h, four one-way trips a month', () => {
    const r = calculateTrip({ beforeHours: 8, afterHours: 5, tripsPerMonth: 4 })
    expect(r.savedPerTripHours).toBe(3)
    expect(r.savedPerMonthHours).toBe(12)
    expect(r.savedPerYearHours).toBe(144)
    expect(r.fuel).toBeNull()
  })

  it('never reports negative savings and treats bad trip counts as zero', () => {
    expect(calculateTrip({ beforeHours: 2, afterHours: 3, tripsPerMonth: 4 }).savedPerTripHours).toBe(0)
    expect(calculateTrip({ beforeHours: 4, afterHours: 2, tripsPerMonth: -3 }).savedPerMonthHours).toBe(0)
    expect(calculateTrip({ beforeHours: 4, afterHours: 2, tripsPerMonth: Number.NaN }).savedPerYearHours).toBe(0)
  })

  it('adds a fuel estimate only when all four optional numbers are given', () => {
    const partial = calculateTrip({ beforeHours: 6, afterHours: 4, tripsPerMonth: 2, beforeKm: 350, afterKm: 300 })
    expect(partial.fuel).toBeNull()
    const full = calculateTrip({ beforeHours: 6, afterHours: 4, tripsPerMonth: 2, beforeKm: 350, afterKm: 300, kmPerLitre: 15, pricePerLitre: 105 })
    expect(full.fuel!.beforePerTrip).toBeCloseTo(2450)
    expect(full.fuel!.afterPerTrip).toBeCloseTo(2100)
    expect(full.fuel!.savedPerMonth).toBeCloseTo(700)
    expect(full.fuel!.savedPerYear).toBeCloseTo(8400)
  })
})

describe('delays and costs', () => {
  it('flags a delay only with two sourced targets where the later is later', () => {
    expect(delayInfo(base)).toBeNull()
    const one = { ...base, latestTarget: { text: 'x', year: 2030, source: 's', stated: '2026-01-01' } }
    expect(delayInfo(one)).toBeNull()
    const same = { ...one, originalTarget: { text: 'y', year: 2030, source: 's', stated: '2020-01-01' } }
    expect(delayInfo(same)).toBeNull()
    const moved = { ...one, originalTarget: { text: 'y', year: 2027, source: 's', stated: '2020-01-01' } }
    expect(delayInfo(moved)!.slipYears).toBe(3)
  })

  it('treats a passed target as passed only when not fully open', () => {
    const passed = { ...base, latestTarget: { text: 'x', year: 2025, source: 's', stated: '2024-01-01' } }
    expect(targetPassed(passed, '2026-12-25')).toBe(true)
    expect(targetPassed({ ...passed, stage: 'operational' }, '2026-12-25')).toBe(false)
    expect(targetPassed({ ...passed, latestTarget: { ...passed.latestTarget, year: 2026 } }, '2026-12-25')).toBe(false)
  })

  it('compares approved with revised cost only', () => {
    expect(costChange({ ...base, costs: [{ crore: 100, kind: 'reported', note: '', source: 's' }] })).toBeNull()
    const c = costChange({
      ...base,
      costs: [
        { crore: 100, kind: 'approved', note: '', source: 's' },
        { crore: 150, kind: 'revised', note: '', source: 's' },
      ],
    })!
    expect(c.changeCrore).toBe(50)
    expect(c.changePct).toBe(50)
  })

  it('finds the documented Bengaluru–Chennai slip and cost revision', () => {
    const r = recordFor({ id: 'bengaluru-chennai-expressway' })
    expect(delayInfo(r)!.slipYears).toBe(3)
    expect(costChange(r)!.changePct).toBe(34.5)
  })

  it('does not call a project delayed from elapsed time alone', () => {
    for (const project of PROJECTS) {
      const r = recordFor(project)
      if (!r.originalTarget || !r.latestTarget) expect(delayInfo(r), project.id).toBeNull()
    }
  })
})

describe('state statistics', () => {
  it('counts every project in each state it serves, from the dataset', () => {
    const stats = stateStats(PROJECTS, 'Maharashtra')
    const expected = PROJECTS.filter((p) => p.states.includes('Maharashtra'))
    expect(stats.total).toBe(expected.length)
    expect(Object.values(stats.byStatus).reduce((a, b) => a + b, 0)).toBe(stats.total)
    expect(Object.values(stats.byCategory).reduce((a, b) => a + b, 0)).toBe(stats.total)
    expect(stats.byStatus.Operational).toBe(expected.filter((p) => p.status === 'Operational').length)
  })

  it('covers every state named in the dataset exactly once', () => {
    const states = new Set(PROJECTS.flatMap((p) => p.states))
    const all = allStateStats(PROJECTS)
    expect(all.map((s) => s.state).sort()).toEqual([...states].sort())
    expect(new Set(all.map((s) => s.slug)).size).toBe(all.length)
  })

  it('makes stable url slugs', () => {
    expect(slugify('Dadra and Nagar Haveli and Daman and Diu')).toBe('dadra-and-nagar-haveli-and-daman-and-diu')
    expect(slugify('Jammu & Kashmir')).toBe('jammu-and-kashmir')
  })
})

describe('timeline', () => {
  it('keeps actual events and targets apart and sorted', () => {
    const { actual, targets } = timelineEvents(PROJECTS)
    expect(actual.every((e) => e.milestone.kind === 'actual')).toBe(true)
    expect(targets.every((e) => e.milestone.kind === 'target')).toBe(true)
    const dates = actual.map((e) => e.milestone.date)
    expect([...dates].sort()).toEqual(dates)
  })

  it('filters by category, state and status', () => {
    const metro = timelineEvents(PROJECTS, { category: 'metro' })
    expect(metro.actual.every((e) => e.project.category === 'metro')).toBe(true)
    const up = timelineEvents(PROJECTS, { state: 'Uttar Pradesh' })
    expect(up.actual.every((e) => e.project.states.includes('Uttar Pradesh'))).toBe(true)
    const open = timelineEvents(PROJECTS, { status: 'Operational' })
    expect(open.actual.every((e) => e.project.status === 'Operational')).toBe(true)
  })

  it('counts events per year consistently', () => {
    const { actual } = timelineEvents(PROJECTS)
    const total = eventsPerYear(actual).reduce((sum, y) => sum + y.count, 0)
    expect(total).toBe(actual.length)
  })
})

describe('nearby and completeness', () => {
  it('finds Ambur-area projects by straight-line distance and sorts them', () => {
    const near = projectsNear(PROJECTS, [12.79, 78.72], 100)
    expect(near.map((n) => n.project.id)).toContain('bengaluru-chennai-expressway')
    const km = near.map((n) => n.km)
    expect([...km].sort((a, b) => a - b)).toEqual(km)
  })

  it('reports field coverage out of the total', () => {
    for (const row of completeness(PROJECTS)) {
      expect(row.total).toBe(PROJECTS.length)
      expect(row.have).toBeGreaterThanOrEqual(0)
      expect(row.have).toBeLessThanOrEqual(row.total)
    }
  })
})

describe('formatting', () => {
  it('formats crore and dates', () => {
    expect(formatCrore(8480)).toBe('₹8,480 crore')
    expect(formatCrore(200000)).toBe('₹2 lakh crore')
    expect(formatDate('2026-04-29')).toBe('29 Apr 2026')
    expect(formatDate('2027-12')).toBe('Dec 2027')
    expect(formatDate('2024')).toBe('2024')
  })
})
