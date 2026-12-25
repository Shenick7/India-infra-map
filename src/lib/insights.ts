import { RECORDS } from '../data/records'
import {
  CATEGORY_ORDER,
  type Category,
  type CostFigure,
  type LatLng,
  type Milestone,
  type Project,
  type ProjectRecord,
  type SourceRef,
  type Status,
} from '../data/types'
import { distanceToCorridorKm } from './geo'

/** The date the dataset was last reviewed against its sources. */
export const DATA_AS_OF = '2026-12-25'
export const NOT_VERIFIED = 'Not publicly verified'

export function recordFor(project: Pick<Project, 'id'>): ProjectRecord {
  const record = RECORDS[project.id]
  if (!record) throw new Error(`No verification record for ${project.id}`)
  return record
}

export function sourceById(record: ProjectRecord, id: string | undefined): SourceRef | undefined {
  return id ? record.sources.find((source) => source.id === id) : undefined
}

export function formatCrore(crore: number): string {
  if (crore >= 100000) {
    const lakh = crore / 100000
    return `₹${lakh.toLocaleString('en-IN', { maximumFractionDigits: 2 })} lakh crore`
  }
  return `₹${crore.toLocaleString('en-IN', { maximumFractionDigits: 2 })} crore`
}

/** "2026-04-29" → "29 Apr 2026", "2027-12" → "Dec 2027", "2024" → "2024". */
export function formatDate(date: string): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const [y, m, d] = date.split('-')
  if (d) return `${Number(d)} ${months[Number(m) - 1]} ${y}`
  if (m) return `${months[Number(m) - 1]} ${y}`
  return y
}

export function yearOf(date: string): number {
  return Number(date.slice(0, 4))
}

// ---------------------------------------------------------------- delays and costs

export interface DelayInfo {
  originalYear: number
  latestYear: number
  slipYears: number
  originalText: string
  latestText: string
  originalSource?: SourceRef
  latestSource?: SourceRef
  reason?: { text: string; source?: SourceRef }
}

/**
 * A project counts as delayed only when two sourced targets exist and the later one is later.
 * Elapsed time alone never marks a project as delayed.
 */
export function delayInfo(record: ProjectRecord): DelayInfo | null {
  const { originalTarget: o, latestTarget: l } = record
  if (!o || !l || l.year <= o.year) return null
  return {
    originalYear: o.year,
    latestYear: l.year,
    slipYears: l.year - o.year,
    originalText: o.text,
    latestText: l.text,
    originalSource: sourceById(record, o.source),
    latestSource: sourceById(record, l.source),
    reason: record.delayReason
      ? { text: record.delayReason.text, source: sourceById(record, record.delayReason.source) }
      : undefined,
  }
}

/** A stated target year that has already ended while the project is not fully open. */
export function targetPassed(record: ProjectRecord, asOf = DATA_AS_OF): boolean {
  const target = record.latestTarget ?? record.originalTarget
  if (!target || record.stage === 'operational' || record.stage === 'cancelled') return false
  return target.year < yearOf(asOf)
}

export interface CostChange {
  from: CostFigure
  to: CostFigure
  changeCrore: number
  changePct: number
}

/** Compares the first approved figure with the last revised one, only when both are sourced. */
export function costChange(record: ProjectRecord): CostChange | null {
  const from = record.costs.find((cost) => cost.kind === 'approved')
  const to = record.costs.filter((cost) => cost.kind === 'revised').at(-1)
  if (!from || !to) return null
  const changeCrore = to.crore - from.crore
  return { from, to, changeCrore, changePct: Math.round((changeCrore / from.crore) * 1000) / 10 }
}

// ---------------------------------------------------------------- state dashboards

export interface StateStats {
  state: string
  slug: string
  total: number
  byStatus: Record<Status, number>
  byCategory: Record<Category, number>
  delayed: number
  targetPassed: number
  highConfidence: number
  projects: Project[]
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function stateStats(projects: Project[], state: string): StateStats {
  const inState = projects.filter((project) => project.states.includes(state))
  const byStatus: Record<Status, number> = {
    Operational: 0,
    'Partially Open': 0,
    'Under Construction': 0,
    Planned: 0,
  }
  const byCategory = Object.fromEntries(CATEGORY_ORDER.map((c) => [c, 0])) as Record<Category, number>
  let delayed = 0
  let passed = 0
  let high = 0
  for (const project of inState) {
    byStatus[project.status] += 1
    byCategory[project.category] += 1
    const record = recordFor(project)
    if (delayInfo(record)) delayed += 1
    if (targetPassed(record)) passed += 1
    if (record.confidence === 'high') high += 1
  }
  return {
    state,
    slug: slugify(state),
    total: inState.length,
    byStatus,
    byCategory,
    delayed,
    targetPassed: passed,
    highConfidence: high,
    projects: inState,
  }
}

export function allStateStats(projects: Project[]): StateStats[] {
  const states = [...new Set(projects.flatMap((project) => project.states))]
  return states
    .map((state) => stateStats(projects, state))
    .sort((a, b) => b.total - a.total || a.state.localeCompare(b.state))
}

// ---------------------------------------------------------------- timeline

export interface TimelineEvent {
  project: Project
  milestone: Milestone
  year: number
  source?: SourceRef
}

export interface TimelineFilter {
  category?: Category | 'all'
  state?: string | null
  status?: Status | 'all'
}

function passes(project: Project, filter: TimelineFilter): boolean {
  return (
    (!filter.category || filter.category === 'all' || project.category === filter.category) &&
    (!filter.state || project.states.includes(filter.state)) &&
    (!filter.status || filter.status === 'all' || project.status === filter.status)
  )
}

/**
 * Documented milestones, oldest first. Actual events and stated targets are returned in separate
 * lists so a target can never be shown as something that happened.
 */
export function timelineEvents(
  projects: Project[],
  filter: TimelineFilter = {},
): { actual: TimelineEvent[]; targets: TimelineEvent[] } {
  const actual: TimelineEvent[] = []
  const targets: TimelineEvent[] = []
  for (const project of projects) {
    if (!passes(project, filter)) continue
    const record = recordFor(project)
    for (const milestone of record.milestones) {
      const event = { project, milestone, year: yearOf(milestone.date), source: sourceById(record, milestone.source) }
      ;(milestone.kind === 'actual' ? actual : targets).push(event)
    }
  }
  const byDate = (a: TimelineEvent, b: TimelineEvent) =>
    a.milestone.date.localeCompare(b.milestone.date) || a.project.name.localeCompare(b.project.name)
  return { actual: actual.sort(byDate), targets: targets.sort(byDate) }
}

/** Counts of documented actual openings and milestones per year, for comparing years. */
export function eventsPerYear(events: TimelineEvent[]): Array<{ year: number; count: number }> {
  const counts = new Map<number, number>()
  for (const event of events) counts.set(event.year, (counts.get(event.year) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([year, count]) => ({ year, count }))
}

// ---------------------------------------------------------------- travel calculator

export interface TripInput {
  beforeHours: number
  afterHours: number
  tripsPerMonth: number
  /** Optional, all four needed for a fuel estimate. */
  beforeKm?: number
  afterKm?: number
  kmPerLitre?: number
  pricePerLitre?: number
}

export interface TripResult {
  savedPerTripHours: number
  savedPerMonthHours: number
  savedPerYearHours: number
  fuel: null | {
    beforePerTrip: number
    afterPerTrip: number
    savedPerMonth: number
    savedPerYear: number
  }
}

function positive(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

/**
 * User calculation, not an official estimate. Example: 8h → 5h saves 3h a trip; four one-way
 * trips a month save 12h a month and 144h a year. Negative savings are reported as 0.
 */
export function calculateTrip(input: TripInput): TripResult {
  const trips = positive(input.tripsPerMonth) ? input.tripsPerMonth : 0
  const perTrip = Math.max(0, (input.beforeHours || 0) - (input.afterHours || 0))
  let fuel: TripResult['fuel'] = null
  if (positive(input.beforeKm) && positive(input.afterKm) && positive(input.kmPerLitre) && positive(input.pricePerLitre)) {
    const beforePerTrip = (input.beforeKm / input.kmPerLitre) * input.pricePerLitre
    const afterPerTrip = (input.afterKm / input.kmPerLitre) * input.pricePerLitre
    const perTripSaved = beforePerTrip - afterPerTrip
    fuel = {
      beforePerTrip,
      afterPerTrip,
      savedPerMonth: perTripSaved * trips,
      savedPerYear: perTripSaved * trips * 12,
    }
  }
  return {
    savedPerTripHours: perTrip,
    savedPerMonthHours: perTrip * trips,
    savedPerYearHours: perTrip * trips * 12,
    fuel,
  }
}

// ---------------------------------------------------------------- nearby

export interface NearbyProject {
  project: Project
  km: number
}

/** Straight-line distance from a point to each project's indicative line or pin. */
export function projectsNear(projects: Project[], point: LatLng, maxKm = 100): NearbyProject[] {
  return projects
    .map((project) => {
      const lines = project.segments ?? [project.waypoints]
      const km = Math.min(...lines.map((line) => distanceToCorridorKm(point, line)))
      return { project, km }
    })
    .filter((item) => item.km <= maxKm)
    .sort((a, b) => a.km - b.km)
}

// ---------------------------------------------------------------- completeness

export interface Completeness {
  field: string
  have: number
  total: number
}

export function completeness(projects: Project[]): Completeness[] {
  const records = projects.map((project) => recordFor(project))
  const count = (test: (r: ProjectRecord, p: Project) => boolean) =>
    projects.filter((project, i) => test(records[i], project)).length
  const total = projects.length
  return [
    { field: 'At least one linked source', have: count((r) => r.sources.length > 0), total },
    { field: 'An official source (government, agency or lender)', have: count((r) => r.sources.some((s) => s.official)), total },
    { field: 'Implementing authority', have: count((r) => r.authority.length > 0), total },
    { field: 'Length (km) or capacity', have: count((_, p) => p.lengthKm !== undefined || Boolean(p.capacity)), total },
    { field: 'Approved cost', have: count((r) => r.costs.some((c) => c.kind === 'approved')), total },
    { field: 'Revised cost', have: count((r) => r.costs.some((c) => c.kind === 'revised')), total },
    { field: 'Original completion target', have: count((r) => Boolean(r.originalTarget)), total },
    { field: 'Latest completion target', have: count((r) => Boolean(r.latestTarget)), total },
    { field: 'Dated actual milestone (opening or approval)', have: count((r) => r.milestones.some((m) => m.kind === 'actual')), total },
    { field: 'Official or reported journey times', have: count((r) => r.travelTime.basis !== 'estimate'), total },
    { field: 'Package-wise progress', have: 0, total },
    { field: 'District-level coverage', have: 0, total },
    { field: 'Surveyed route geometry', have: 0, total },
  ]
}

export const CONFIDENCE_LABEL: Record<ProjectRecord['confidence'], string> = {
  high: 'High: key facts from an official source',
  medium: 'Medium: key facts from reputable news or trade reports',
  low: 'Low: only older or secondary sources found',
}

export const TIME_BASIS_LABEL: Record<ProjectRecord['travelTime']['basis'], string> = {
  official: 'Official figure',
  reported: 'Reported figure',
  estimate: 'Bharat Build estimate, not an official figure',
}
