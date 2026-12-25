import { CITIES } from '../data/cities'
import { PROJECTS } from '../data/projects'
import { TIMELINE_MAX, TIMELINE_MIN } from './timeline'

export interface RouteState {
  projectId: string | null
  cityId: string | null
  year: number | null
}

/** Reads /p/:id, /city/:id and ?year= into app state. Unknown ids are ignored. */
export function parseRoute(pathname: string, search: string): RouteState {
  const state: RouteState = { projectId: null, cityId: null, year: null }
  const clean = pathname.replace(/\.html$/, '').replace(/\/+$/, '')
  const params = new URLSearchParams(search)
  const project = clean.match(/^\/p\/([a-z0-9-]+)$/)
  // Older shared links used /?project=<id>; they open the same project.
  const projectId = project ? project[1] : params.get('project')
  if (projectId && PROJECTS.some((p) => p.id === projectId)) state.projectId = projectId
  const city = clean.match(/^\/city\/([a-z0-9-]+)$/)
  if (city && CITIES.some((c) => c.id === city[1])) state.cityId = city[1]
  const yearRaw = params.get('year')
  if (yearRaw && /^\d{4}$/.test(yearRaw)) {
    const year = Number(yearRaw)
    if (year >= TIMELINE_MIN && year <= TIMELINE_MAX) state.year = year
  }
  return state
}

export function buildRoute(state: RouteState): string {
  let path = '/'
  if (state.projectId) path = `/p/${state.projectId}`
  else if (state.cityId) path = `/city/${state.cityId}`
  return state.year !== null ? `${path}?year=${state.year}` : path
}
