import { describe, expect, it } from 'vitest'
import { buildRoute, parseRoute } from './route'

describe('route parsing and building', () => {
  it('parses /p/:id and /city/:id paths', () => {
    expect(parseRoute('/p/mahsr', '')).toEqual({ projectId: 'mahsr', cityId: null, year: null })
    expect(parseRoute('/p/mahsr.html', '')).toEqual({ projectId: 'mahsr', cityId: null, year: null })
    expect(parseRoute('/city/bengaluru', '')).toEqual({ projectId: null, cityId: 'bengaluru', year: null })
  })

  it('keeps legacy /?project=:id and /?city=:id share links working', () => {
    expect(parseRoute('/', '?project=mahsr')).toEqual({ projectId: 'mahsr', cityId: null, year: null })
    expect(parseRoute('/', '?project=delhi-phase-4&year=2028')).toEqual({
      projectId: 'delhi-phase-4',
      cityId: null,
      year: 2028,
    })
    expect(parseRoute('/', '?city=mumbai')).toEqual({ projectId: null, cityId: 'mumbai', year: null })
  })

  it('ignores unknown ids and out-of-range years', () => {
    expect(parseRoute('/p/does-not-exist', '?year=1999')).toEqual({
      projectId: null,
      cityId: null,
      year: null,
    })
    expect(parseRoute('/', '?project=fake-id&year=2099')).toEqual({
      projectId: null,
      cityId: null,
      year: null,
    })
  })

  it('builds canonical clean routes', () => {
    expect(buildRoute({ projectId: 'mahsr', cityId: null, year: null })).toBe('/p/mahsr')
    expect(buildRoute({ projectId: null, cityId: 'chennai', year: 2028 })).toBe('/city/chennai?year=2028')
    expect(buildRoute({ projectId: null, cityId: null, year: null })).toBe('/')
  })
})
