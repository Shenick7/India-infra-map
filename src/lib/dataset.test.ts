import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { inIndiaBounds } from './geo'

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
      for (const point of project.waypoints) {
        expect(inIndiaBounds(point)).toBe(true)
      }
    }
  })

  it('covers all four categories with required fields', () => {
    const categories = new Set(PROJECTS.map((project) => project.category))
    expect(categories).toEqual(new Set(['expressway', 'hsr', 'metro', 'airport']))
    for (const project of PROJECTS) {
      expect(project.name.length).toBeGreaterThan(0)
      expect(project.completionPct).toBeGreaterThanOrEqual(0)
      expect(project.completionPct).toBeLessThanOrEqual(100)
      expect(project.asOf).toBe('Late 2026')
      expect(project.keyCities.length).toBeGreaterThan(0)
      expect(project.states.length).toBeGreaterThan(0)
      expect(project.highlights.length).toBeGreaterThan(0)
      expect(project.sourceAgency.length).toBeGreaterThan(0)
      expect(project.travelTimeBeforeHours).toBeGreaterThan(project.travelTimeAfterHours)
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
