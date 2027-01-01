import { describe, expect, it } from 'vitest'
import {
  BEING_BUILT,
  DAMS,
  INSTALLED_SPLIT,
  LINK_ONLY_NOTES,
  NON_FOSSIL_SHARE,
  NUCLEAR_TARGET,
  PLANTS,
  POWER_CHECKED_ON,
  POWER_SOURCES,
  POWER_TOTAL,
  POWER_TOTAL_EARLIER,
  SOLAR_PARKS,
  UNDER_IMPLEMENTATION,
  WATER_PROJECTS,
} from '../data/power'
import { PROJECTS } from '../data/projects'
import { powerBody, powerPage, powerPath, powerSource } from './power'

const OFFICIAL = [/(^|\.)pib\.gov\.in$/, /\.gov\.in$/, /\.nic\.in$/, /(^|\.)sansad\.in$/, /^thdc\.co\.in$/]

function text(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

const allFigures = [POWER_TOTAL, NON_FOSSIL_SHARE, POWER_TOTAL_EARLIER, NUCLEAR_TARGET, ...INSTALLED_SPLIT, ...UNDER_IMPLEMENTATION, ...BEING_BUILT]

describe('Power and water data', () => {
  it('uses only official https sources, none dated after the check', () => {
    expect(new Set(POWER_SOURCES.map((s) => s.id)).size).toBe(POWER_SOURCES.length)
    for (const s of POWER_SOURCES) {
      const u = new URL(s.url)
      expect(u.protocol).toBe('https:')
      expect(OFFICIAL.some((re) => re.test(u.hostname))).toBe(true)
      expect(s.published <= POWER_CHECKED_ON).toBe(true)
    }
  })

  it('takes every copied figure from PIB, and keeps link-only sources to links', () => {
    for (const f of allFigures) expect(powerSource(f.source).reuse).toBe('pib')
    for (const p of PLANTS) {
      expect(powerSource(p.todaySource).reuse).toBe('pib')
      if (p.target) expect(powerSource(p.target.source).reuse).toBe('pib')
    }
    for (const w of WATER_PROJECTS) {
      expect(powerSource(w.source).reuse).toBe('pib')
      if (w.link) expect(powerSource(w.link).reuse).toBe('link-only')
    }
    for (const d of [DAMS.specified, DAMS.operational, DAMS.underConstruction, DAMS.liveStorage, DAMS.overFifty]) expect(powerSource(d.source).reuse).toBe('pib')
    for (const n of LINK_ONLY_NOTES) expect(powerSource(n.source).reuse).toBe('link-only')
    expect(powerSource(SOLAR_PARKS.sanctioned.source).reuse).toBe('pib')
    expect(powerSource(SOLAR_PARKS.commissioned2026.source).reuse).toBe('pib')
  })

  it('copies the PIB headline figures exactly', () => {
    expect(POWER_TOTAL.value).toBe('569.35')
    expect(NON_FOSSIL_SHARE.value).toBe('318.48')
    expect(INSTALLED_SPLIT.find((f) => f.label === 'Solar')?.value).toBe('180.54')
    expect(BEING_BUILT[0].value).toBe('56.625')
    expect(DAMS.specified.value).toBe('6628')
    expect(DAMS.underConstruction.value).toBe('83')
  })

  it('never shows the hybrid rows as installed capacity', () => {
    for (const f of [...INSTALLED_SPLIT, ...UNDER_IMPLEMENTATION]) expect(f.label.toLowerCase()).not.toContain('hybrid')
  })

  it('has unique plant and water project ids and links only to tracker projects that exist', () => {
    const ids = new Set(PROJECTS.map((p) => p.id))
    expect(new Set(PLANTS.map((p) => p.id)).size).toBe(PLANTS.length)
    expect(new Set(WATER_PROJECTS.map((w) => w.id)).size).toBe(WATER_PROJECTS.length)
    for (const x of [...PLANTS, ...WATER_PROJECTS]) for (const id of x.projectIds ?? []) expect(ids.has(id)).toBe(true)
  })
})

describe('Bijli aur paani page', () => {
  const html = powerPage()
  const body = text(html)

  it('is served at /bijli-paani with the signature and motto', () => {
    expect(powerPath).toBe('/bijli-paani')
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('Aaj aur kal, ek jagah')
    expect(body).toContain('Bijli aur paani · Power and water')
  })

  it('has no undefined values and links every source', () => {
    expect(body).not.toContain('undefined')
    for (const s of POWER_SOURCES) expect(html).toContain(`href="${s.url.replace(/&/g, '&amp;')}"`)
  })

  it('shows status by shape and words, and says when a figure is not published', () => {
    expect(html).toContain('st-operational')
    expect(html).toContain('st-under-construction')
    expect(html).toContain('st-partially-open')
    expect(body).toContain('Not in the PIB releases used here')
    expect(body).toContain('Not published: the December 2026 reply gives no completion date.')
  })

  it('keeps the solar parks count conflict visible', () => {
    expect(body).toContain('56 parks')
    expect(body).toContain('total of 54 parks')
  })

  it('links to the Budget power and water sections', () => {
    const b = powerBody()
    expect(b).toContain('href="/budget#power"')
    expect(b).toContain('href="/budget#water"')
  })
})
