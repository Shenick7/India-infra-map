import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { buildInsights } from './insights'

describe('buildInsights', () => {
  const insights = buildInsights(PROJECTS)

  it('category and status counts reconcile with the total', () => {
    expect(insights.byCategory.reduce((sum, row) => sum + row.count, 0)).toBe(insights.total)
    expect(insights.byStatus.reduce((sum, row) => sum + row.count, 0)).toBe(insights.total)
    expect(insights.total).toBe(PROJECTS.length)
  })

  it('state rows count multi-state projects in each state they serve', () => {
    const stateTotal = insights.byState.reduce((sum, row) => sum + row.total, 0)
    const memberships = PROJECTS.reduce((sum, p) => sum + p.states.length, 0)
    expect(stateTotal).toBe(memberships)
    for (const row of insights.byState) {
      expect(row.operational + row.partiallyOpen + row.underConstruction + row.planned).toBe(row.total)
    }
  })

  it('openings timeline is sorted and covers every dated project', () => {
    const years = insights.openingsByYear.map((row) => row.year)
    expect(years).toEqual([...years].sort((a, b) => a - b))
    const dated = insights.openingsByYear.reduce((sum, row) => sum + row.projects.length, 0)
    expect(dated).toBe(PROJECTS.filter((p) => p.openingYear !== null).length)
  })

  it('completeness never exceeds the dataset', () => {
    const c = insights.completeness
    expect(c.withSources).toBeLessThanOrEqual(insights.total)
    expect(c.withCost).toBeLessThanOrEqual(insights.total)
    expect(c.sourceLinks).toBeGreaterThanOrEqual(c.withSources)
  })
})
