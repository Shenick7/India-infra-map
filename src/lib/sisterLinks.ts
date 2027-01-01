/**
 * Links from Bharat Build to the maker's other two sites: DarshanSlot and SJ Tours and Travels.
 * A quiet "From the same maker" line in the footer, and on state and transit city pages a short
 * block that deep-links only to temples DarshanSlot really has a page for in that place.
 */
import {
  DARSHANSLOT,
  DARSHANSLOT_READ_ON,
  DARSHAN_TEMPLES,
  SISTER_UTM,
  SJ_TRAVEL,
  type DarshanTemple,
} from '../data/sisterSites'
import { formatDate } from './insights'
import { escapeAttr as esc } from './pages'

/** Adds the one plain tag to a sister-site address, keeping any path. */
export function withUtm(url: string): string {
  return `${url}${url.includes('?') ? '&' : '?'}${SISTER_UTM}`
}

export function darshanTempleUrl(temple: Pick<DarshanTemple, 'id'>): string {
  return withUtm(`${DARSHANSLOT.home}temple/${temple.id}/`)
}

export const darshanSlotHome = (): string => withUtm(DARSHANSLOT.home)
export const sjTravelHome = (): string => withUtm(SJ_TRAVEL.home)

const norm = (s: string) => s.trim().toLowerCase()

/** "Ahmedabad and Gandhinagar" → ["ahmedabad", "gandhinagar"]; "Delhi NCR" → ["delhi"]. */
function cityParts(cityName: string): string[] {
  return cityName
    .replace(/\s+NCR$/i, '')
    .split(/\s+and\s+|\s*\/\s*/i)
    .map(norm)
    .filter(Boolean)
}

export interface TempleMatch {
  /** Temples whose DarshanSlot town is this city. */
  inCity: DarshanTemple[]
  /** Other DarshanSlot temples in the same state or UT. */
  inState: DarshanTemple[]
}

/**
 * DarshanSlot temples for a place. A city name is matched against DarshanSlot's own town for
 * each temple (whole words only, so "Delhi NCR" never matches a temple elsewhere); the state
 * must match exactly as both sites spell it.
 */
export function templesFor(state: string, cityName?: string): TempleMatch {
  const inStateAll = DARSHAN_TEMPLES.filter((t) => norm(t.state) === norm(state))
  if (!cityName) return { inCity: [], inState: inStateAll }
  const parts = new Set(cityParts(cityName))
  const inCity = inStateAll.filter((t) => cityParts(t.city).some((p) => parts.has(p)))
  return { inCity, inState: inStateAll.filter((t) => !inCity.includes(t)) }
}

function ext(href: string, label: string): string {
  return `<a href="${esc(href)}" rel="noopener" target="_blank">${label}</a>`
}

/** One line for the shared footer of every static page. */
export function sisterFooter(): string {
  return `<p class="sister-foot"><span class="signature">From the same maker</span> · ${ext(
    darshanSlotHome(),
    `<b>${esc(DARSHANSLOT.name)}</b>: ${esc(DARSHANSLOT.blurb)}`,
  )} · ${ext(sjTravelHome(), `<b>${esc(SJ_TRAVEL.name)}</b>: ${esc(SJ_TRAVEL.blurb)}`)}</p>`
}

function templeList(list: DarshanTemple[]): string {
  return list.map((t) => `<li>${ext(darshanTempleUrl(t), esc(t.name))} <span class="muted">· ${esc(t.city)}</span></li>`).join('')
}

/**
 * The contextual block for a state page (city omitted) or a transit city page. Temples appear
 * only where DarshanSlot has a page for one in that city or state; the travel line always shows.
 */
export function sisterSection(place: { state: string; cityName?: string }): string {
  const label = place.cityName ?? place.state
  const { inCity, inState } = place.state ? templesFor(place.state, place.cityName) : { inCity: [], inState: [] }
  const temples: string[] = []
  if (inCity.length) temples.push(`<h3>Temples with darshan slots in ${esc(label)}</h3><ul class="plain">${templeList(inCity)}</ul>`)
  if (inState.length) {
    const head = place.cityName ? `Elsewhere in ${esc(place.state)}` : `Temples with darshan slots in ${esc(place.state)}`
    temples.push(`<h3>${head}</h3><ul class="plain">${templeList(inState)}</ul>`)
  }
  const darshan = temples.length
    ? `<div class="sister-col">${temples.join('')}<p class="muted">Quota dates, dress code and the official booking portal for each temple are on ${ext(
        darshanSlotHome(),
        esc(DARSHANSLOT.name),
      )}. Temple list as on DarshanSlot, read ${esc(formatDate(DARSHANSLOT_READ_ON))}.</p></div>`
    : ''
  const travel = `<div class="sister-col"><h3>Travelling here?</h3><p>${ext(sjTravelHome(), `<b>${esc(SJ_TRAVEL.name)}</b>`)} can help plan the trip to ${esc(
    label,
  )}.</p></div>`
  return `<aside class="sister" aria-label="From the same maker"><p class="stamp">From the same maker</p><div class="sister-grid">${darshan}${travel}</div></aside>`
}
