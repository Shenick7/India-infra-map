import { PROMISES, type PromiseEntry, type When } from '../data/promises'
import type { Project } from '../data/types'

function parse(when: When): { year: number; month: number | null } {
  const [y, m] = when.split('-').map(Number)
  return { year: y, month: m ? m : null }
}

/**
 * Months between the promise and now, counted so the delay is never overstated:
 * a year-only promise counts from December of that year, a year-only "now" from January.
 */
export function monthsLate(entry: Pick<PromiseEntry, 'promised' | 'now'>): number {
  const p = parse(entry.promised)
  const n = parse(entry.now)
  const from = p.year * 12 + ((p.month ?? 12) - 1)
  const to = n.year * 12 + ((n.month ?? 1) - 1)
  return Math.max(0, to - from)
}

/** True when the figure is a floor: a year-only date, or a target that hasn't happened yet. */
export function isAtLeast(entry: Pick<PromiseEntry, 'promised' | 'now' | 'nowKind'>): boolean {
  return entry.nowKind === 'target' || !entry.promised.includes('-') || !entry.now.includes('-')
}

export function formatMonths(months: number): string {
  if (months <= 0) return 'on time'
  const years = Math.floor(months / 12)
  const rest = months % 12
  const y = years ? `${years} yr${years === 1 ? '' : 's'}` : ''
  const m = rest ? `${rest} mo` : ''
  return [y, m].filter(Boolean).join(' ')
}

export function delayLabel(entry: PromiseEntry): string {
  const months = monthsLate(entry)
  if (months <= 0) return entry.nowKind === 'opened' ? 'Opened on time' : 'On time so far'
  const amount = formatMonths(months)
  if (entry.nowKind === 'opened') return `${isAtLeast(entry) ? 'At least ' : ''}${amount} late`
  return `At least ${amount} late`
}

export function promiseFor(projectId: string): PromiseEntry | undefined {
  return PROMISES.find((p) => p.projectId === projectId)
}

export interface PromiseRow {
  entry: PromiseEntry
  project: Project
  months: number
}

/** Every tracked project, longest delay first. */
export function promiseRows(projects: Project[]): PromiseRow[] {
  const byId = new Map(projects.map((p) => [p.id, p]))
  return PROMISES.flatMap((entry) => {
    const project = byId.get(entry.projectId)
    return project ? [{ entry, project, months: monthsLate(entry) }] : []
  }).sort((a, b) => b.months - a.months || a.project.name.localeCompare(b.project.name))
}

/** WhatsApp / X text for the tracker, linking back to the site. */
export function formatDelaysShareText(rows: PromiseRow[], siteUrl: string): string {
  const lines = rows.slice(0, 5).map(
    (r) => `• ${r.project.shortName}: promised ${r.entry.promisedLabel} → ${r.entry.nowLabel} (${delayLabel(r.entry).toLowerCase()})`,
  )
  return ['Promised vs now: India’s big projects', ...lines, '', `Sources for every date: ${siteUrl}`].join('\n')
}
