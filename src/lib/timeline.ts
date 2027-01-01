import type { Project } from '../data/types'

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000

/** Calendar year in Asia/Kolkata (IST, UTC+5:30). */
export function currentYearInIst(now: Date = new Date()): number {
  return new Date(now.getTime() + IST_OFFSET_MS).getUTCFullYear()
}

/**
 * The slider starts at 2026 so that year stays available as history.
 * The year labelled "(now)" is computed from today's date in India.
 */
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
