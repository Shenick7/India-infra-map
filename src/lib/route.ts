import { CITIES } from '../data/cities'
import { PROJECTS } from '../data/projects'
import { TIMELINE_MAX, TIMELINE_MIN } from './timeline'

export interface RouteState {
  projectId: string | null
  cityId: string | null
  year: number | null
}

/**
 * Reads /p/:id, /city/:id, legacy /?project=:id, /?city=:id and ?year= into app state.
 * Unknown ids are ignored.
 */
export function parseRoute(pathname: string, search: string): RouteState {
  const state: RouteState = { projectId: null, cityId: null, year: null }
  const clean = pathname.replace(/\.html$/, '').replace(/\/+$/, '')
  const params = new URLSearchParams(search)

  const project = clean.match(/^\/p\/([a-z0-9-]+)$/)
  if (project && PROJECTS.some((p) => p.id === project[1])) {
    state.projectId = project[1]
  } else {
    const legacyProject = params.get('project')
    if (legacyProject && PROJECTS.some((p) => p.id === legacyProject)) {
      state.projectId = legacyProject
    }
  }

  const city = clean.match(/^\/city\/([a-z0-9-]+)$/)
  if (city && CITIES.some((c) => c.id === city[1])) {
    state.cityId = city[1]
  } else if (!state.projectId) {
    const legacyCity = params.get('city')
    if (legacyCity && CITIES.some((c) => c.id === legacyCity)) {
      state.cityId = legacyCity
    }
  }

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
