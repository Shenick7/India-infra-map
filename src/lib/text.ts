/** Splits "Mumbai → Ahmedabad: 5h 25m (fastest train today, Vande Bharat)" into route and note. */
export function splitTime(value: string | undefined): { route: string; note: string | null } {
  if (!value) return { route: '', note: null }
  const [route] = value.split(':')
  const note = value.match(/\(([^)]+)\)/)
  return { route: route.trim(), note: note ? note[1] : null }
}

export const REPO_URL = 'https://github.com/Shenick7/India-infra-map'
