import type { Project } from '../data/types'
import { CATEGORY_META } from '../data/types'
import { formatHours, hoursSaved } from './filters'

export const SITE_URL = 'https://india-infra-map.vercel.app'

export function projectUrl(project: Project): string {
  return `${SITE_URL}/?project=${encodeURIComponent(project.id)}`
}

export function formatShareText(project: Project): string {
  const saved = hoursSaved(project)
  const length = project.lengthKm
    ? `${project.lengthKm} km`
    : (project.capacity ?? 'Flagship project')
  const tag = project.plannedTag ? ` · ${project.plannedTag}` : ''
  return [
    `${project.name}`,
    `${CATEGORY_META[project.category].short} · ${project.status}${tag}`,
    `${project.completionPct}% complete as of ${project.asOf} (curated estimate)`,
    `${project.travelTimeBefore.replace(/^.*: /, '')} → ${project.travelTimeAfter.replace(/^.*: /, '')} · Saves ${formatHours(saved)}`,
    `Opens: ${project.expectedOpening}`,
    `${length} · Source agency: ${project.sourceAgency}`,
    '',
    projectUrl(project),
    'India Infra Map — A Shenick Jain Product',
  ].join('\n')
}

export function shareTargets(project: Project): { x: string; whatsapp: string } {
  const text = encodeURIComponent(formatShareText(project))
  return {
    x: `https://twitter.com/intent/tweet?text=${text}`,
    whatsapp: `https://wa.me/?text=${text}`,
  }
}
