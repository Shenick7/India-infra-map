import type { Project } from '../data/types'
import { CATEGORY_META } from '../data/types'
import { formatHours, hoursSaved } from './filters'

export function formatShareText(project: Project): string {
  const saved = hoursSaved(project)
  const length = project.lengthKm
    ? `${project.lengthKm} km`
    : (project.capacity ?? 'Flagship project')
  const tag = project.plannedTag ? ` · ${project.plannedTag}` : ''
  return [
    `${project.name}`,
    `${CATEGORY_META[project.category].short} · ${project.status}${tag}`,
    `${project.completionPct}% complete as of ${project.asOf}`,
    `${project.travelTimeBefore.replace(/^.*: /, '')} → ${project.travelTimeAfter.replace(/^.*: /, '')} · Saves ${formatHours(saved)}`,
    `Opens: ${project.expectedOpening}`,
    `${length} · ${project.sourceAgency}`,
    '',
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
