import type { Project } from '../data/types'

export interface MilestoneSpec {
  projectId: string
  milestone: string
  /** ISO date (YYYY-MM-DD) representing the announced target window. */
  targetDate: string
  targetLabel: string
}

/**
 * Verified upcoming target milestones from the curated dataset (as of 25 Dec 2026).
 * Every date is an announced target window, never a guaranteed opening date.
 */
export const UPCOMING_MILESTONES: MilestoneSpec[] = [
  {
    projectId: 'mumbai-line-4',
    milestone: 'First stretch (Thane)',
    targetDate: '2027-01-31',
    targetLabel: 'Jan–Feb 2027 target',
  },
  {
    projectId: 'kochi-phase-2',
    milestone: 'Pink Line to Infopark',
    targetDate: '2027-08-15',
    targetLabel: 'Aug 2027 target',
  },
  {
    projectId: 'mahsr',
    milestone: 'First bullet train section (Gujarat)',
    targetDate: '2027-08-31',
    targetLabel: 'Aug–Sep 2027 target',
  },
  {
    projectId: 'namma-pink',
    milestone: 'Underground stretch',
    targetDate: '2027-09-15',
    targetLabel: 'Sep 2027 target',
  },
  {
    projectId: 'delhi-phase-4',
    milestone: 'Priority corridors',
    targetDate: '2027-12-31',
    targetLabel: 'Dec 2027 target',
  },
]

export interface MilestoneCountdown extends MilestoneSpec {
  project: Project
  daysUntil: number
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Calendar day difference in IST (Asia/Kolkata, UTC+5:30). */
export function daysUntilInIst(targetIso: string, now: Date = new Date()): number {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS)
  const todayUtcMs = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate())
  const [y, m, d] = targetIso.split('-').map(Number)
  const targetUtcMs = Date.UTC(y, m - 1, d)
  return Math.round((targetUtcMs - todayUtcMs) / DAY_MS)
}

export function formatCountdown(days: number): string {
  if (days <= 0) return 'Target window'
  if (days === 1) return '1 day'
  if (days < 60) return `${days} days`
  const months = Math.round(days / 30.4375)
  return `~${months} mo (${days}d)`
}

export function getUpcomingCountdowns(
  projects: Project[],
  now: Date = new Date(),
  limit = 4,
): MilestoneCountdown[] {
  const byId = new Map(projects.map((p) => [p.id, p]))
  const items: MilestoneCountdown[] = []
  for (const spec of UPCOMING_MILESTONES) {
    const project = byId.get(spec.projectId)
    if (!project || project.status === 'Operational') continue
    items.push({
      ...spec,
      project,
      daysUntil: daysUntilInIst(spec.targetDate, now),
    })
  }
  return items.sort((a, b) => a.daysUntil - b.daysUntil).slice(0, limit)
}
