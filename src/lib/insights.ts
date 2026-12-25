import { CATEGORY_META, STATUS_ORDER, type Category, type Project, type Status } from '../data/types'
import { hasTimeComparison } from './filters'

/**
 * Every number here is computed from the tracked dataset only.
 * Coverage is flagship projects, not every project in India, so these
 * counts must never be presented as state rankings or national totals.
 */
export interface Insights {
  total: number
  byCategory: Array<{ category: Category; label: string; count: number }>
  byStatus: Array<{ status: Status; count: number }>
  byState: Array<{
    state: string
    total: number
    operational: number
    partiallyOpen: number
    underConstruction: number
    planned: number
  }>
  openingsByYear: Array<{ year: number; projects: Project[] }>
  completeness: {
    withSources: number
    sourceLinks: number
    withCost: number
    withLength: number
    withTimeComparison: number
    withCompletionPct: number
  }
}

export function buildInsights(projects: Project[]): Insights {
  const states = new Map<string, Insights['byState'][number]>()
  for (const project of projects) {
    for (const state of project.states) {
      const row = states.get(state) ?? {
        state,
        total: 0,
        operational: 0,
        partiallyOpen: 0,
        underConstruction: 0,
        planned: 0,
      }
      row.total += 1
      if (project.status === 'Operational') row.operational += 1
      else if (project.status === 'Partially Open') row.partiallyOpen += 1
      else if (project.status === 'Under Construction') row.underConstruction += 1
      else row.planned += 1
      states.set(state, row)
    }
  }

  const years = new Map<number, Project[]>()
  for (const project of projects) {
    if (project.openingYear === null) continue
    const list = years.get(project.openingYear) ?? []
    list.push(project)
    years.set(project.openingYear, list)
  }

  return {
    total: projects.length,
    byCategory: (Object.keys(CATEGORY_META) as Category[]).map((category) => ({
      category,
      label: CATEGORY_META[category].label,
      count: projects.filter((p) => p.category === category).length,
    })),
    byStatus: STATUS_ORDER.map((status) => ({
      status,
      count: projects.filter((p) => p.status === status).length,
    })),
    byState: [...states.values()].sort(
      (a, b) => b.total - a.total || a.state.localeCompare(b.state),
    ),
    openingsByYear: [...years.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([year, list]) => ({
        year,
        projects: [...list].sort((a, b) => a.name.localeCompare(b.name)),
      })),
    completeness: {
      withSources: projects.filter((p) => (p.sources?.length ?? 0) > 0).length,
      sourceLinks: projects.reduce((sum, p) => sum + (p.sources?.length ?? 0), 0),
      withCost: projects.filter((p) => p.estimatedCostCrore !== null).length,
      withLength: projects.filter((p) => p.lengthKm !== undefined).length,
      withTimeComparison: projects.filter(hasTimeComparison).length,
      withCompletionPct: projects.filter((p) => p.completionPct !== null).length,
    },
  }
}
