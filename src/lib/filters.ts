import { CITIES } from '../data/cities'
import type { Category, City, Project, Status, YearFilter } from '../data/types'
import { distanceToCorridorKm } from './geo'

export function hoursSaved(project: Project): number {
  return Math.max(0, project.travelTimeBeforeHours - project.travelTimeAfterHours)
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
  if (year === '2026') {
    return isOpenNow(project) || (project.openingYear !== null && project.openingYear <= 2026)
  }
  if (year === '2027') {
    return isOpenNow(project) || (project.openingYear !== null && project.openingYear <= 2027)
  }
  return project.openingYear === null || project.openingYear >= 2028
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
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
  return q.split(' ').every((token) => haystack.includes(token))
}

export function cityRadiusKm(project: Project): number {
  if (project.category === 'metro' || project.category === 'airport') return 70
  return 140
}

export function projectImpactsCity(project: Project, city: City): boolean {
  const names = [city.name, ...city.aliases].map(normalize)
  const cityHit = [...project.keyCities, ...project.stops, ...project.states].some(
    (value) => names.some((name) => normalize(value).includes(name) || name.includes(normalize(value))),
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
}

export function filterProjects(projects: Project[], filters: FilterState): Project[] {
  const cityFiltered = filters.cityId
    ? projectsNearCity(projects, filters.cityId)
    : projects
  return cityFiltered.filter(
    (project) =>
      matchesCategory(project, filters.category) &&
      matchesStatus(project, filters.status) &&
      matchesYear(project, filters.year) &&
      matchesSearch(project, filters.query),
  )
}

export function countByCategory(projects: Project[]): Record<Category | 'all', number> {
  return {
    all: projects.length,
    expressway: projects.filter((p) => p.category === 'expressway').length,
    hsr: projects.filter((p) => p.category === 'hsr').length,
    metro: projects.filter((p) => p.category === 'metro').length,
    airport: projects.filter((p) => p.category === 'airport').length,
  }
}
