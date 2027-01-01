import { describe, expect, it } from 'vitest'
import {
  CARGO_COLUMNS,
  CARGO_TOTALS,
  COMING_NEXT,
  MAJOR_PORT_COUNT,
  MAJOR_PORTS,
  PORT_HEADLINES,
  PORT_SOURCES,
  SAGARMALA_FIGURES,
  WATERWAY_FIGURES,
  WATERWAYS,
  BUDGET_WATERWAYS,
} from '../data/ports'
import { PROJECTS } from '../data/projects'
import { growth, portsBody, portsPage, sourceById, tonnes } from './ports'

const OFFICIAL_HOSTS = [/(^|\.)pib\.gov\.in$/, /\.gov\.in$/, /\.nic\.in$/, /(^|\.)sansad\.in$/]

function text(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

const allFigures = [...PORT_HEADLINES, ...COMING_NEXT.flatMap((c) => c.facts), ...WATERWAY_FIGURES, ...SAGARMALA_FIGURES]

describe('Ports data', () => {
  it('cites only official https sources, each once', () => {
    expect(new Set(PORT_SOURCES.map((s) => s.id)).size).toBe(PORT_SOURCES.length)
    for (const s of PORT_SOURCES) {
      const url = new URL(s.url)
      expect(url.protocol).toBe('https:')
      expect(OFFICIAL_HOSTS.some((re) => re.test(url.hostname))).toBe(true)
      if (s.date) expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('points every figure at a listed source that allows reuse', () => {
    const ids = [
      MAJOR_PORT_COUNT.source,
      BUDGET_WATERWAYS.source,
      CARGO_COLUMNS.fy2526.source,
      CARGO_COLUMNS.aprNov2627.source,
      ...allFigures.map((f) => f.source),
      ...MAJOR_PORTS.map((p) => p.stateSource),
      ...WATERWAYS.map((w) => w.source),
    ]
    for (const id of ids) {
      expect(() => sourceById(id)).not.toThrow()
      expect(sourceById(id).reuse).toBe('free')
    }
  })

  it('takes nothing from JNPA or sansad.in', () => {
    for (const s of PORT_SOURCES) {
      const host = new URL(s.url).hostname
      if (host.endsWith('jnport.gov.in') || host.endsWith('sansad.in')) expect(s.reuse).toBe('link')
    }
  })

  it('lists the 12 operational Major Ports once each, with a state', () => {
    expect(MAJOR_PORTS).toHaveLength(12)
    expect(new Set(MAJOR_PORTS.map((p) => p.id)).size).toBe(12)
    for (const p of MAJOR_PORTS) expect(p.state.length).toBeGreaterThan(0)
    expect(MAJOR_PORT_COUNT.quote).toContain('14 Major Ports out of which 12')
  })

  it('matches the printed totals of the ministry tables', () => {
    // Check only: the page shows the printed totals, not this sum.
    const sum = (k: 'fy2526' | 'aprNov2627') => MAJOR_PORTS.reduce((n, p) => n + p[k].tonnes, 0)
    expect(sum('fy2526')).toBe(CARGO_TOTALS.fy2526.tonnes)
    expect(sum('aprNov2627')).toBe(CARGO_TOTALS.aprNov2627.tonnes)
    expect(MAJOR_PORTS.reduce((n, p) => n + p.fy2526.previous, 0)).toBe(CARGO_TOTALS.fy2526.previous)
    expect(MAJOR_PORTS.reduce((n, p) => n + p.aprNov2627.previous, 0)).toBe(CARGO_TOTALS.aprNov2627.previous)
  })

  it('links only to projects that exist', () => {
    const ids = new Set(PROJECTS.map((p) => p.id))
    expect(ids.has('vadhavan-port')).toBe(true)
    for (const c of COMING_NEXT) if (c.projectId) expect(ids.has(c.projectId)).toBe(true)
  })

  it('has no empty or undefined values', () => {
    for (const f of allFigures) {
      for (const v of [f.value, f.label, f.asOn]) {
        expect(v).toBeTruthy()
        expect(v).not.toContain('undefined')
      }
    }
  })
})

describe('Ports page', () => {
  it('formats tonnes and growth as printed', () => {
    expect(tonnes(156450830)).toBe('15,64,50,830')
    expect(growth(9.5)).toBe('+9.50%')
    expect(growth(-1.23)).toBe('-1.23%')
  })

  it('carries the signature, the stamp line and the Budget link', () => {
    const html = portsPage()
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('Aaj aur kal, ek jagah')
    expect(text(html)).toContain('Bandargah aur jalmarg · Ports and waterways')
    expect(html).toContain('href="/budget#ports"')
    expect(html).toContain('href="/projects/vadhavan-port"')
    expect(html).not.toContain('undefined')
  })

  it('shows both official totals and both sides of each conflict', () => {
    const t = text(portsBody())
    expect(t).toContain('915.17 million tonnes')
    expect(t).toContain('914.73 million tonnes')
    expect(t).toContain('20.4 million TEUs')
    expect(t).toContain('14.2 million TEU')
    expect(t).toContain('2031')
    expect(t).toContain('2029')
    expect(t).toContain('does not name the other two')
    expect(t).toContain('15,64,50,830')
    expect(t).toContain('Not published')
  })

  it('links every source in the credits', () => {
    const html = portsBody()
    for (const s of PORT_SOURCES) expect(html).toContain(`href="${s.url.replace(/&/g, '&amp;')}"`)
  })
})
