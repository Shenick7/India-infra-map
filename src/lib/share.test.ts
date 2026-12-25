import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import type { Project } from '../data/types'
import { formatCityShareText, openSummary } from './share'

const byStatus = (status: Project['status']) => PROJECTS.find((p) => p.status === status)!

describe('openSummary', () => {
  it('never counts partly open projects as open', () => {
    const list = [byStatus('Operational'), byStatus('Partially Open'), byStatus('Planned')]
    expect(openSummary(list)).toBe('1 open, 1 partly open, 1 still coming')
  })

  it('leaves out groups with no projects', () => {
    expect(openSummary([byStatus('Partially Open'), byStatus('Under Construction')])).toBe(
      '1 partly open, 1 still coming',
    )
  })

  it('city share text uses the same wording', () => {
    const city = { id: 'x', name: 'Testpur', lat: 0, lng: 0, zoom: 9 } as never
    expect(formatCityShareText(city, [byStatus('Partially Open')])).toContain('1 partly open.')
    expect(formatCityShareText(city, [byStatus('Partially Open')])).not.toContain('already open')
  })
})

describe('data fixes', () => {
  it('Delhi–Varanasi uses the 3.5 hour figure from its cited source', () => {
    const p = PROJECTS.find((x) => x.id === 'delhi-varanasi-hsr')!
    expect(p.travelTimeAfterHours).toBe(3.5)
  })

  it('every project with a cited source links over https', () => {
    for (const p of PROJECTS) for (const s of p.sources ?? []) expect(s.url).toMatch(/^https:\/\//)
  })
})
