import type { Project } from '../data/types'

/** The slider starts at the current year: the dataset has no reliable first-opening dates for earlier years. */
export const TIMELINE_MIN = 2026
export const TIMELINE_MAX = 2030

export type TimelineState = 'open' | 'partial' | 'coming'

/**
 * Where a project stands by the end of `year`, using its status today and its target
 * full-opening year. Targets are official or reported targets, not guarantees.
 */
export function stateInYear(project: Project, year: number): TimelineState {
  if (project.status === 'Operational') return 'open'
  if (project.openingYear !== null && project.openingYear <= year) return 'open'
  if (project.status === 'Partially Open') return 'partial'
  return 'coming'
}

export interface TimelineSummary {
  year: number
  open: number
  partial: number
  coming: number
  newlyOpen: Project[]
}

export function summarizeYear(projects: Project[], year: number): TimelineSummary {
  const summary: TimelineSummary = { year, open: 0, partial: 0, coming: 0, newlyOpen: [] }
  for (const project of projects) {
    const state = stateInYear(project, year)
    summary[state] += 1
    if (state === 'open' && stateInYear(project, year - 1) !== 'open') summary.newlyOpen.push(project)
  }
  return summary
}
