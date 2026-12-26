import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { CATEGORY_ORDER } from '../data/types'
import { distanceToCorridorKm, inIndiaBounds } from './geo'
import { hasTimeComparison } from './filters'

describe('dataset integrity', () => {
  it('has at least 35 flagship projects', () => {
    expect(PROJECTS.length).toBeGreaterThanOrEqual(35)
  })

  it('uses unique ids', () => {
    const ids = PROJECTS.map((project) => project.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps every waypoint inside India bounds', () => {
    for (const project of PROJECTS) {
      expect(project.waypoints.length).toBeGreaterThan(0)
      expect(inIndiaBounds(project.pin)).toBe(true)
      for (const point of [...project.waypoints, ...(project.segments ?? []).flat()]) {
        expect(inIndiaBounds(point)).toBe(true)
      }
    }
  })

  it('puts every pin on its own line', () => {
    for (const project of PROJECTS) {
      const lines = project.segments ?? [project.waypoints]
      const off = Math.min(...lines.map((line) => distanceToCorridorKm(project.pin, line)))
      expect(off, project.id).toBeLessThan(1)
    }
  })

  it('covers every category with required fields', () => {
    const categories = new Set(PROJECTS.map((project) => project.category))
    expect(categories).toEqual(new Set(CATEGORY_ORDER))
    for (const project of PROJECTS) {
      expect(project.name.length).toBeGreaterThan(0)
      expect(project.asOf).toBe('25 Dec 2026')
      expect(project.keyCities.length).toBeGreaterThan(0)
      expect(project.states.length).toBeGreaterThan(0)
      expect(project.highlights.length).toBeGreaterThan(0)
      expect(project.sourceAgency.length).toBeGreaterThan(0)
    }
  })

  it('only shows completion % where it is official (operational = 100)', () => {
    for (const project of PROJECTS) {
      if (project.status === 'Operational') expect(project.completionPct, project.id).toBe(100)
      else expect(project.completionPct, project.id).toBeNull()
    }
  })

  it('keeps before/after pairs complete and positive', () => {
    for (const project of PROJECTS) {
      const fields = [
        project.travelTimeBefore,
        project.travelTimeAfter,
        project.travelTimeBeforeHours,
        project.travelTimeAfterHours,
      ]
      const set = fields.filter((value) => value !== undefined).length
      expect([0, 4], project.id).toContain(set)
      if (hasTimeComparison(project)) {
        expect(project.travelTimeBeforeHours!, project.id).toBeGreaterThan(project.travelTimeAfterHours!)
      }
    }
  })

  it('gives airports no invented time savings', () => {
    for (const project of PROJECTS.filter((p) => p.category === 'airport')) {
      expect(hasTimeComparison(project), project.id).toBe(false)
    }
  })

  it('uses https links for every source', () => {
    for (const project of PROJECTS) {
      for (const source of project.sources ?? []) {
        expect(source.url, project.id).toMatch(/^https:\/\//)
        expect(source.label.length).toBeGreaterThan(0)
      }
    }
  })

  it('tags planned HSR corridors as Planned / DPR', () => {
    const plannedHsr = PROJECTS.filter(
      (project) => project.category === 'hsr' && project.status === 'Planned',
    )
    expect(plannedHsr.length).toBeGreaterThanOrEqual(3)
    for (const project of plannedHsr) {
      expect(project.plannedTag).toBe('Planned / DPR')
    }
  })
})
