import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { NAV } from './staticPages'
import { SITE_URL } from './share'
import { PINS } from './pincode'
import {
  DEFAULT_RADIUS_KM,
  NEAR_ME_JS,
  NOT_PUBLISHED,
  RADII_KM,
  formatKm,
  isPinCode,
  lookupPin,
  nearMeCatalog,
  nearMePage,
  nearMePath,
  openingLabel,
  parseRadius,
  PIN_LOAD_ERROR,
  progressLabel,
  projectsNearPoint,
  readPinGroup,
  shareListText,
  shareListUrl,
} from './nearMe'
import { formatDate, recordFor } from './insights'

describe('projects near me', () => {
  it('offers only the four published radii and defaults to 25 km', () => {
    expect([...RADII_KM]).toEqual([10, 25, 50, 100])
    expect(DEFAULT_RADIUS_KM).toBe(25)
    expect(parseRadius('50')).toBe(50)
    expect(parseRadius('12')).toBe(25)
    expect(parseRadius(null)).toBe(25)
  })

  it('accepts a six-digit Indian PIN and rejects the rest', () => {
    expect(isPinCode('110001')).toBe(true)
    expect(isPinCode('635802')).toBe(true)
    expect(isPinCode('011001')).toBe(false)
    expect(isPinCode('11001')).toBe(false)
    expect(isPinCode('1100011')).toBe(false)
  })

  it('looks up PIN centroids from the bundled India Post directory', () => {
    const delhi = lookupPin('110001')
    expect(delhi.ok).toBe(true)
    if (delhi.ok) {
      expect(delhi.hit.state).toBe('Delhi')
      expect(delhi.hit.lat).toBeGreaterThan(28)
      expect(delhi.hit.lon).toBeGreaterThan(77)
    }
    expect(lookupPin('000000')).toEqual({ ok: false, reason: 'invalid' })
    expect(lookupPin('999999')).toEqual({ ok: false, reason: 'unknown' })
    expect(lookupPin('110072')).toEqual({ ok: false, reason: 'no-location' })
    expect(PINS.licence).toMatch(/GODL/)
  })

  it('sorts nearby projects by distance and respects the radius', () => {
    const point: [number, number] = [28.6227, 77.2195]
    const near = projectsNearPoint(point, 25)
    expect(near.length).toBeGreaterThan(0)
    for (let i = 1; i < near.length; i++) expect(near[i].km).toBeGreaterThanOrEqual(near[i - 1].km)
    for (const hit of near) expect(hit.km).toBeLessThanOrEqual(25)
    const wider = projectsNearPoint(point, 100)
    expect(wider.length).toBeGreaterThanOrEqual(near.length)
    expect(projectsNearPoint(point, 10).every((h) => h.km <= 10)).toBe(true)
  })

  it('never invents a progress figure or an opening date', () => {
    expect(progressLabel(null)).toBe(NOT_PUBLISHED)
    expect(progressLabel(undefined)).toBe(NOT_PUBLISHED)
    expect(progressLabel(100)).toBe('100%')
    expect(openingLabel('')).toBe(NOT_PUBLISHED)
    expect(openingLabel('   ')).toBe(NOT_PUBLISHED)
    expect(openingLabel('December 2027 (first section, as reported)')).toBe(
      'December 2027 (first section, as reported)',
    )
    const catalog = nearMeCatalog()
    expect(catalog).toHaveLength(PROJECTS.length)
    for (const row of catalog) {
      const project = PROJECTS.find((p) => p.id === row.id)!
      expect(row.pct).toBe(project.completionPct)
      if (project.completionPct == null) expect(progressLabel(row.pct)).toBe(NOT_PUBLISHED)
      expect(row.opening).toBe(openingLabel(project.expectedOpening))
      expect(row.source?.url.startsWith('https://')).toBe(true)
      expect(row.verified).toBe(formatDate(recordFor(project).lastVerified))
    }
  })

  it('formats distances without fake precision', () => {
    expect(formatKm(0.4)).toBe('under 1 km')
    expect(formatKm(3.26)).toBe('3.3 km')
    expect(formatKm(24.6)).toBe('25 km')
  })

  it('shares a PIN list with a link that does not carry GPS coordinates', () => {
    const url = shareListUrl({ pin: '110001', km: 25 })
    expect(url).toBe(`${SITE_URL}/near-me?pin=110001&km=25`)
    expect(url).not.toMatch(/lat=|lon=|lng=/)
    const gpsUrl = shareListUrl({ km: 50 })
    expect(gpsUrl).toBe(`${SITE_URL}/near-me?km=50`)
    const text = shareListText({
      pin: '110001',
      place: 'New Delhi, Delhi',
      km: 25,
      items: [{ name: 'Delhi Metro Phase 4', km: 3.2, status: 'Partially Open' }],
    })
    expect(text).toContain('PIN 110001')
    expect(text).toContain('Delhi Metro Phase 4')
    expect(text).toContain('3.2 km')
    expect(text).toContain(url)
    expect(text).not.toMatch(/28\.|77\./)
  })

  it('builds a discoverable page with SEO, sources and the share control', () => {
    const html = nearMePage()
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/near-me" />`)
    expect(html).toContain('Projects near me: India infrastructure by location or PIN code | Bharat Build')
    expect(html).toContain('property="og:title"')
    expect(html).toContain('novalidate')
    expect(html).toContain('Use my location')
    expect(html).toContain('Share this list')
    expect(html).toContain('name="km" value="10"')
    expect(html).toContain('name="km" value="25"')
    expect(html).toContain('name="km" value="50"')
    expect(html).toContain('name="km" value="100"')
    expect(html).toContain('India Post')
    expect(html).toContain('GODL-India')
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('Aaj aur kal, ek jagah')
    expect(html).toContain(NOT_PUBLISHED)
    expect(html).toContain('last verified')
    expect(html).not.toContain('Last updated')
    expect(NAV.some(([href]) => href === nearMePath)).toBe(true)
  })

  it('labels the record date Last verified, matching project pages', () => {
    expect(NEAR_ME_JS).toContain('<dt>Last verified</dt>')
    expect(NEAR_ME_JS).not.toContain('Last updated')
    expect(nearMePage()).toContain('the date the record was last verified')
  })

  it('treats a failed PIN file load as a retryable error, not an unknown PIN', () => {
    expect(readPinGroup(500, '{"110001":{}}')).toBeNull()
    expect(readPinGroup(200, '<!doctype html>')).toBeNull()
    expect(readPinGroup(200, '[]')).toBeNull()
    expect(readPinGroup(404, '')).toEqual({})
    expect(readPinGroup(200, '{"110001":{"ll":[28.62,77.22]}}')).toEqual({ '110001': { ll: [28.62, 77.22] } })
    expect(PIN_LOAD_ERROR).toBe("Couldn't load PIN data right now, please try again")
    expect(NEAR_ME_JS).toContain(PIN_LOAD_ERROR)
    expect(NEAR_ME_JS).toContain("if(r.status===404)return {}")
    expect(NEAR_ME_JS).toContain("if(!r.ok)throw new Error('pin-http')")
    expect(NEAR_ME_JS).not.toContain('Could not load the PIN code list')
  })

  it('keeps location in the browser: PIN fetch is same-origin and GPS is never posted', () => {
    expect(NEAR_ME_JS).toContain("fetch(pinDir+'/'+pre+'.json')")
    expect(NEAR_ME_JS).toContain('JSON.parse(t)')
    expect(NEAR_ME_JS).toContain("No post office with PIN code")
    expect(NEAR_ME_JS).toContain('navigator.geolocation.getCurrentPosition')
    expect(NEAR_ME_JS).not.toMatch(/nominatim|googleapis|api-key|openstreetmap.org\/search/i)
    expect(NEAR_ME_JS).not.toMatch(/fetch\(['"]https?:/)
    expect(() => new Function(NEAR_ME_JS)).not.toThrow()
  })
})
