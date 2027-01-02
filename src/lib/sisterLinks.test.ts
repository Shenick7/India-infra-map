import { describe, expect, it } from 'vitest'
import { DARSHAN_TEMPLES, DARSHANSLOT, SJ_TRAVEL } from '../data/sisterSites'
import { PROJECTS } from '../data/projects'
import { METRO_SYSTEMS } from '../data/metroSystems'
import { MORE_FREE_TOOLS, darshanTempleUrl, sisterFooter, sisterSection, templesFor, withUtm } from './sisterLinks'
import { layout, statePage } from './staticPages'
import { transitCities, transitCityPage } from './transitPages'
import { embedCards } from './embedPages'

const ids = (list: { id: string }[]) => list.map((t) => t.id).sort()

describe('sister-site links', () => {
  it('uses the two real home pages with only utm_source=bharatbuild', () => {
    expect(DARSHANSLOT.home).toBe('https://darshanslot.pages.dev/')
    expect(SJ_TRAVEL.home).toBe('https://sjtravel.in/')
    expect(withUtm(SJ_TRAVEL.home)).toBe('https://sjtravel.in/?utm_source=bharatbuild')
    expect(withUtm('https://x.example/?a=1')).toBe('https://x.example/?a=1&utm_source=bharatbuild')
  })

  it('deep-links to DarshanSlot temple pages at /temple/<id>/', () => {
    expect(darshanTempleUrl({ id: 'siddhivinayak' })).toBe('https://darshanslot.pages.dev/temple/siddhivinayak/?utm_source=bharatbuild')
  })

  it('has unique temple ids in the slug form DarshanSlot uses', () => {
    const all = DARSHAN_TEMPLES.map((t) => t.id)
    expect(new Set(all).size).toBe(all.length)
    for (const id of all) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/)
  })

  it('maps states to the temples DarshanSlot has there', () => {
    expect(ids(templesFor('Tamil Nadu').inState)).toEqual(['meenakshi', 'rameswaram'])
    expect(ids(templesFor('Uttar Pradesh').inState)).toEqual(['ayodhya', 'banke-bihari', 'kashi'])
    expect(ids(templesFor('Maharashtra').inState)).toEqual(['shirdi', 'siddhivinayak'])
    expect(templesFor('Delhi').inState).toEqual([])
    expect(templesFor('Karnataka').inState).toEqual([])
    expect(templesFor('  tamil nadu ').inState.length).toBe(2)
  })

  it('puts a temple in a city only when DarshanSlot gives that town', () => {
    const mumbai = templesFor('Maharashtra', 'Mumbai')
    expect(ids(mumbai.inCity)).toEqual(['siddhivinayak'])
    expect(ids(mumbai.inState)).toEqual(['shirdi'])
    expect(templesFor('Maharashtra', 'Navi Mumbai').inCity).toEqual([])
    expect(templesFor('Maharashtra', 'Pune').inCity).toEqual([])
    expect(templesFor('Delhi', 'Delhi NCR')).toEqual({ inCity: [], inState: [] })
    expect(ids(templesFor('Uttar Pradesh', 'Noida and Greater Noida').inState)).toEqual(['ayodhya', 'banke-bihari', 'kashi'])
    expect(ids(templesFor('Kerala', 'Thiruvananthapuram').inCity)).toEqual(['padmanabhaswamy'])
  })

  it('every transit city state is spelt the way the temple list spells states', () => {
    const templeStates = new Set(DARSHAN_TEMPLES.map((t) => t.state))
    const bbStates = new Set([...PROJECTS.flatMap((p) => p.states), ...METRO_SYSTEMS.map((m) => m.state)])
    // A spelling drift (e.g. "J&K") would silently hide links, so the shared states must overlap.
    for (const s of ['Tamil Nadu', 'Uttar Pradesh', 'Maharashtra', 'Kerala', 'Gujarat', 'Jammu and Kashmir', 'Punjab']) {
      expect(templeStates.has(s)).toBe(true)
      expect(bbStates.has(s)).toBe(true)
    }
  })

  it('renders the block with temples only where they exist, and always the travel line', () => {
    const tn = sisterSection({ state: 'Tamil Nadu' })
    expect(tn).toContain('Temples with darshan slots in Tamil Nadu')
    expect(tn).toContain('https://darshanslot.pages.dev/temple/meenakshi/?utm_source=bharatbuild')
    expect(tn).toContain('Travelling here?')
    expect(tn).toContain('https://sjtravel.in/?utm_source=bharatbuild')
    const ka = sisterSection({ state: 'Karnataka' })
    expect(ka).not.toContain('darshan slots')
    expect(ka).toContain('plan the trip to Karnataka')
    const mumbai = sisterSection({ state: 'Maharashtra', cityName: 'Mumbai' })
    expect(mumbai).toContain('Temples with darshan slots in Mumbai')
    expect(mumbai).toContain('Elsewhere in Maharashtra')
    for (const html of [tn, ka, mumbai]) {
      for (const a of html.match(/<a [^>]*>/g) ?? []) expect(a).toContain('rel="noopener"')
    }
  })

  it('renders the closed More free tools block with plain links and without Bharat Build', () => {
    const html = sisterFooter()
    expect(html).toContain('<details class="more-free-tools">')
    expect(html).not.toContain('<details class="more-free-tools" open')
    expect(html).toContain('<summary>More free tools from us</summary>')
    expect(html).toContain('<nav aria-label="More free tools from us">')
    expect(MORE_FREE_TOOLS).toHaveLength(7)
    for (const tool of MORE_FREE_TOOLS) {
      expect(html).toContain(`<a href="${tool.href}">${tool.name}</a> — ${tool.blurb}`)
    }
    expect(html).not.toContain('bharatbuild-site.pages.dev')
    expect(html).not.toContain('Bharat Build')
    expect(html).not.toMatch(/nofollow|utm_|rel=|target=/)
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1])
    expect(hrefs).toEqual(MORE_FREE_TOOLS.map((t) => t.href))
  })

  it('adds the More free tools block to English and Hindi static pages, and keeps sister sections', () => {
    const page = layout({ meta: { path: '/x', title: 'X', description: 'X', image: 'https://e.example/a.png', imageAlt: 'X' }, active: '/', body: '' })
    expect(page).toContain(sisterFooter())
    expect(page).toContain('More free tools from us')
    expect(page).not.toContain('From the same maker')
    const hindi = layout({
      meta: { path: '/hi', title: 'X', description: 'X', image: 'https://e.example/a.png', imageAlt: 'X' },
      active: '/hi',
      body: '',
      lang: 'hi',
    })
    expect(hindi).toContain(sisterFooter())
    expect(hindi).toContain('More free tools from us')
    const tn = statePage(PROJECTS, 'Tamil Nadu')
    expect(tn).toContain(sisterFooter())
    expect(tn).toContain('From the same maker')
    expect(tn).toContain('/temple/rameswaram/?utm_source=bharatbuild')
  })

  it('does not add the footer block to embedded widgets', () => {
    for (const { path, html } of embedCards([])) {
      expect(html, path).not.toContain('more-free-tools')
      expect(html, path).not.toContain('More free tools from us')
    }
  })

  it('adds the block to transit city pages', () => {
    const mumbai = transitCities([]).find((c) => c.id === 'mumbai')
    expect(mumbai).toBeTruthy()
    const html = transitCityPage(mumbai!, '2027-01-01')
    expect(html).toContain('Temples with darshan slots in Mumbai')
    expect(html).toContain('/temple/siddhivinayak/?utm_source=bharatbuild')
    const delhi = transitCities([]).find((c) => c.id === 'delhi')!
    expect(transitCityPage(delhi, '2027-01-01')).not.toContain('/temple/')
  })
})
