import { CITIES } from '../data/cities'
import { CATEGORY_ORDER, type Category, type City, type Project, type Status, type YearFilter } from '../data/types'
import { distanceToCorridorKm } from './geo'
import { RECORDS } from '../data/records'

export function hasTimeComparison(project: Project): boolean {
  return (
    typeof project.travelTimeBeforeHours === 'number' &&
    typeof project.travelTimeAfterHours === 'number'
  )
}

/** Hours saved, or 0 when the project has no sourced like-for-like comparison. */
export function hoursSaved(project: Project): number {
  if (!hasTimeComparison(project)) return 0
  return Math.max(0, (project.travelTimeBeforeHours ?? 0) - (project.travelTimeAfterHours ?? 0))
}

/** True when the before/after times are a Bharat Build estimate rather than an official or reported figure. */
export function isTimeEstimate(project: Pick<Project, 'id'>): boolean {
  return (RECORDS[project.id]?.travelTime.basis ?? 'estimate') === 'estimate'
}

/** "Saves 3h 10m" for sourced figures, "Saves ~3h 10m (est.)" for estimates. */
export function savesLabel(project: Project, verb = 'Saves'): string {
  const saved = formatHours(hoursSaved(project))
  return isTimeEstimate(project) ? `${verb} ~${saved} (est.)` : `${verb} ${saved}`
}

/** One-line summary used in lists: "Saves 3h 10m · Planned" or just the status. */
export function listSummary(project: Project): string {
  const saved = hoursSaved(project)
  return saved > 0 ? `${savesLabel(project)} · ${project.status}` : project.status
}

export function formatHours(hours: number): string {
  const totalMinutes = Math.round(hours * 60)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

export function isOpenNow(project: Project): boolean {
  return project.status === 'Operational' || project.status === 'Partially Open'
}

export function matchesCategory(
  project: Project,
  category: Category | 'all',
): boolean {
  return category === 'all' || project.category === category
}

export function matchesStatus(project: Project, status: Status | 'all'): boolean {
  return status === 'all' || project.status === status
}

export function matchesYear(project: Project, year: YearFilter): boolean {
  if (year === 'all') return true
  if (year === 'open') return isOpenNow(project)
  if (year === '2027') {
    return isOpenNow(project) || (project.openingYear !== null && project.openingYear <= 2027)
  }
  return project.openingYear === null || project.openingYear >= 2028
}

export function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

/** True when `phrase` appears in `text` as whole words ("poona" is not in "Poonamallee"). */
export function containsWords(text: string, phrase: string): boolean {
  const needle = normalize(phrase)
  if (!needle) return false
  return ` ${normalize(text)} `.includes(` ${needle} `)
}

export function matchesSearch(project: Project, query: string): boolean {
  const q = normalize(query)
  if (!q) return true
  const haystack = normalize(
    [
      project.name,
      project.shortName,
      project.category,
      project.status,
      project.sourceAgency,
      project.plannedTag ?? '',
      ...project.states,
      ...project.keyCities,
      ...project.stops,
      ...project.highlights,
    ].join(' '),
  )
  return q.split(' ').every((token) => containsWords(haystack, token))
}

/** How far from a city a project's line may pass and still count as "near" it. */
export function cityRadiusKm(project: Project): number {
  if (project.category === 'metro' || project.category === 'airport' || project.category === 'port') return 70
  // Short urban roads and sea links (Coastal Road, Atal Setu, Dwarka) only serve their own city.
  if (project.lengthKm !== undefined && project.lengthKm < 40) return 40
  return 100
}

export function projectImpactsCity(project: Project, city: City): boolean {
  const names = [city.name, ...city.aliases]
  const cityHit = [...project.keyCities, ...project.stops].some((value) =>
    names.some((name) => containsWords(value, name) || containsWords(name, value)),
  )
  if (cityHit) return true
  return distanceToCorridorKm([city.lat, city.lng], project.waypoints) <= cityRadiusKm(project)
}

export function projectsNearCity(projects: Project[], cityId: string): Project[] {
  const city = CITIES.find((item) => item.id === cityId)
  if (!city) return []
  return projects
    .filter((project) => projectImpactsCity(project, city))
    .sort((a, b) => hoursSaved(b) - hoursSaved(a) || a.name.localeCompare(b.name))
}

export interface FilterState {
  category: Category | 'all'
  status: Status | 'all'
  year: YearFilter
  query: string
  cityId: string | null
  /** State or union territory name, exactly as listed in project.states. */
  state?: string | null
}

export function matchesState(project: Project, state: string | null | undefined): boolean {
  return !state || project.states.includes(state)
}

/** Every state or UT named by at least one project, alphabetically. */
export function allStates(projects: Project[]): string[] {
  return [...new Set(projects.flatMap((project) => project.states))].sort((a, b) => a.localeCompare(b))
}

export function filterProjects(projects: Project[], filters: FilterState): Project[] {
  const cityFiltered = filters.cityId
    ? projectsNearCity(projects, filters.cityId)
    : projects
  return cityFiltered.filter(
    (project) =>
      matchesCategory(project, filters.category) &&
      matchesState(project, filters.state) &&
      matchesStatus(project, filters.status) &&
      matchesYear(project, filters.year) &&
      matchesSearch(project, filters.query),
  )
}

export function countByCategory(projects: Project[]): Record<Category | 'all', number> {
  const counts = { all: projects.length } as Record<Category | 'all', number>
  for (const category of CATEGORY_ORDER) {
    counts[category] = projects.filter((p) => p.category === category).length
  }
  return counts
}
