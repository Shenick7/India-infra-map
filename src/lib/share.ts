import type { City, Project } from '../data/types'
import { CATEGORY_META } from '../data/types'
import { formatHours, hasTimeComparison, hoursSaved } from './filters'
import { summarizeYear } from './timeline'

export const SITE_URL = 'https://india-infra-map.vercel.app'
export const CREDIT = 'India Infra Map — A Shenick Jain Product'

export function projectPath(project: Pick<Project, 'id'>): string {
  return `/p/${project.id}`
}

export function cityPath(city: Pick<City, 'id'>): string {
  return `/city/${city.id}`
}

export function projectUrl(project: Pick<Project, 'id'>): string {
  return `${SITE_URL}${projectPath(project)}`
}

export function cityUrl(city: Pick<City, 'id'>): string {
  return `${SITE_URL}${cityPath(city)}`
}

export function yearUrl(year: number): string {
  return `${SITE_URL}/?year=${year}`
}

/** "Bridge", "Rail link", "HSR", "Metro"… */
export function typeLabel(project: Project): string {
  return project.typeLabel ?? CATEGORY_META[project.category].short
}

export function sizeLabel(project: Project): string {
  if (project.lengthKm !== undefined) return `${project.lengthKm} km`
  return project.capacity ?? 'Flagship project'
}

export function formatShareText(project: Project): string {
  const lines = [project.name, `${typeLabel(project)} · ${project.status}`]
  if (hasTimeComparison(project)) {
    lines.push(
      `${formatHours(project.travelTimeBeforeHours ?? 0)} → ${formatHours(
        project.travelTimeAfterHours ?? 0,
      )} · Saves ${formatHours(hoursSaved(project))}`,
    )
  }
  lines.push(`Opens: ${project.expectedOpening}`)
  lines.push(`${sizeLabel(project)} · ${project.sourceAgency}`)
  lines.push('', projectUrl(project), CREDIT)
  return lines.join('\n')
}

export function formatCityShareText(city: City, projects: Project[]): string {
  const open = projects.filter((p) => p.status === 'Operational' || p.status === 'Partially Open')
  return [
    `${projects.length} flagship projects near ${city.name} on India Infra Map`,
    `${open.length} already open, ${projects.length - open.length} still coming.`,
    '',
    cityUrl(city),
    CREDIT,
  ].join('\n')
}

export function shareTargets(text: string): { x: string; whatsapp: string } {
  const encoded = encodeURIComponent(text)
  return {
    x: `https://twitter.com/intent/tweet?text=${encoded}`,
    whatsapp: `https://wa.me/?text=${encoded}`,
  }
}

export function yearShareText(year: number, projects: Project[]): string {
  const s = summarizeYear(projects, year)
  return [
    `India by ${year}: ${s.open} flagship projects fully open, ${s.partial} partly open, ${s.coming} still coming.`,
    '',
    yearUrl(year),
    CREDIT,
  ].join('\n')
}
