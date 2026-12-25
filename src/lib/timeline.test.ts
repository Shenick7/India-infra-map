import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { stateInYear, summarizeYear, TIMELINE_MAX, TIMELINE_MIN } from './timeline'
import { buildRoute, parseRoute } from './route'

const get = (id: string) => PROJECTS.find((p) => p.id === id)!

describe('time machine', () => {
  it('keeps operational projects open in every year', () => {
    for (let y = TIMELINE_MIN; y <= TIMELINE_MAX; y += 1) {
      expect(stateInYear(get('ganga-expressway'), y)).toBe('open')
    }
  })

  it('opens projects in their target year, not before', () => {
    const mahsr = get('mahsr')
    expect(stateInYear(mahsr, 2026)).toBe('coming')
    expect(stateInYear(mahsr, 2027)).toBe('open')
    expect(stateInYear(get('delhi-mumbai-expressway'), 2027)).toBe('partial')
    expect(stateInYear(get('delhi-mumbai-expressway'), 2028)).toBe('open')
  })

  it('never opens planned corridors with targets after 2030', () => {
    expect(stateInYear(get('delhi-varanasi-hsr'), TIMELINE_MAX)).toBe('coming')
  })

  it('counts add up and only grow over time', () => {
    let lastOpen = -1
    for (let y = TIMELINE_MIN; y <= TIMELINE_MAX; y += 1) {
      const s = summarizeYear(PROJECTS, y)
      expect(s.open + s.partial + s.coming).toBe(PROJECTS.length)
      expect(s.open).toBeGreaterThanOrEqual(lastOpen)
      lastOpen = s.open
    }
    expect(summarizeYear(PROJECTS, 2027).newlyOpen.map((p) => p.id)).toContain('mahsr')
  })
})

describe('routes', () => {
  it('reads project, city and year links', () => {
    expect(parseRoute('/p/mahsr', '')).toEqual({ projectId: 'mahsr', cityId: null, year: null })
    expect(parseRoute('/p/mahsr/', '')).toEqual({ projectId: 'mahsr', cityId: null, year: null })
    expect(parseRoute('/city/ambur', '?year=2028')).toEqual({ projectId: null, cityId: 'ambur', year: 2028 })
  })

  it('still opens older ?project= links', () => {
    expect(parseRoute('/', '?project=mahsr')).toEqual({ projectId: 'mahsr', cityId: null, year: null })
    expect(parseRoute('/', '?project=parandur-airport').projectId).toBeNull()
  })

  it('ignores unknown ids and out-of-range years', () => {
    expect(parseRoute('/p/not-a-project', '?year=1999')).toEqual({ projectId: null, cityId: null, year: null })
    expect(parseRoute('/', '?year=abcd').year).toBeNull()
  })

  it('round-trips state into a path', () => {
    expect(buildRoute({ projectId: 'atal-setu', cityId: null, year: null })).toBe('/p/atal-setu')
    expect(buildRoute({ projectId: null, cityId: 'pune', year: 2029 })).toBe('/city/pune?year=2029')
    expect(buildRoute({ projectId: null, cityId: null, year: null })).toBe('/')
  })
})
