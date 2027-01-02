/**
 * Links from Bharat Build to the maker's other sites.
 * The shared footer carries a "More free tools from us" block (plain canonical links, omitting
 * Bharat Build itself). State and transit city pages keep a short contextual block that
 * deep-links only to temples DarshanSlot really has a page for in that place.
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

/** Other free tools from the same maker. Bharat Build is omitted on this site. */
export const MORE_FREE_TOOLS: ReadonlyArray<{ name: string; href: string; blurb: string }> = [
  {
    name: 'SJ Tours and Travels',
    href: 'https://www.sjtravel.in/trip-quote',
    blurb: 'See a day-by-day plan and an estimated cost for your trip.',
  },
  {
    name: 'AIKitStart',
    href: 'https://aikitstart.com/tool-finder',
    blurb: 'Answer four short questions to find a free AI tool that suits your work.',
  },
  {
    name: 'DarshanSlot',
    href: 'https://darshanslot.pages.dev/ttd-alerts/',
    blurb: 'Get reminders before Tirumala TTD darshan quota releases.',
  },
  {
    name: 'RaahVue',
    href: 'https://raahvue.pages.dev/share',
    blurb: 'Make a shareable card for your road trip with the route, distance and journey times.',
  },
  {
    name: 'SunSeat',
    href: 'https://getsunseat.pages.dev/golden-hour',
    blurb: 'Check which window to choose for sunrise, sunset or golden hour on your journey.',
  },
  {
    name: 'ShieldIndia',
    href: 'https://shieldindia.pages.dev/scam-checker/',
    blurb: 'Check a suspicious message, link or UPI ID for warning signs, right on your phone.',
  },
  {
    name: 'PrepPal UGC NET',
    href: 'https://preppal-ugcnet.pages.dev/exam-mode/',
    blurb: 'Practise for UGC NET with a free timed mock test.',
  },
]

/**
 * Shared footer block for every static page, including translations. Native <details>, closed
 * by default, with plain links: no nofollow, tracking parameters, or extra scripts.
 */
export function sisterFooter(): string {
  const items = MORE_FREE_TOOLS.map(
    (tool) => `      <li><a href="${esc(tool.href)}">${esc(tool.name)}</a> — ${esc(tool.blurb)}</li>`,
  ).join('\n')
  return `<details class="more-free-tools">
  <summary>More free tools from us</summary>
  <nav aria-label="More free tools from us">
    <ul>
${items}
    </ul>
  </nav>
</details>`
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
