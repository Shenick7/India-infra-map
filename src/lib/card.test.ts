import { describe, expect, it } from 'vitest'
import { CITIES } from '../data/cities'
import { PROJECTS } from '../data/projects'
import { cityCardSvg, escapeXml, makeProjector, OG_SIZE, projectCardSvg, SQUARE_SIZE, wrapText, yearCardSvg } from './card'
import { projectsNearCity } from './filters'

describe('share cards', () => {
  it('escapes text so names with & or < stay valid SVG', () => {
    expect(escapeXml('Chenab Bridge & USBRL <1>')).toBe('Chenab Bridge &amp; USBRL &lt;1&gt;')
    const svg = projectCardSvg(PROJECTS.find((p) => p.id === 'chenab-usbrl')!, PROJECTS)
    expect(svg).toContain('Chenab Rail Bridge / USBRL')
    expect(svg).toContain('Kashmir Link')
    expect(svg).not.toMatch(/& /)
  })

  it('renders every project card at both sizes with the credit and link', () => {
    for (const project of PROJECTS) {
      for (const size of [OG_SIZE, SQUARE_SIZE]) {
        const svg = projectCardSvg(project, PROJECTS, size)
        expect(svg.startsWith('<svg')).toBe(true)
        expect(svg).toContain(`width="${size.width}"`)
        expect(svg).toContain('A Shenick Jain Product')
        expect(svg).toContain(`/p/${project.id}`)
        expect(svg).not.toContain('NaN')
      }
    }
  })

  it('renders city and year cards', () => {
    for (const city of CITIES) {
      const svg = cityCardSvg(city, projectsNearCity(PROJECTS, city.id), PROJECTS)
      expect(svg).toContain(`Near ${escapeXml(city.name)}`)
      expect(svg).not.toContain('NaN')
    }
    const year = yearCardSvg(2028, PROJECTS)
    expect(year).toContain('India by 2028')
    expect(year).not.toContain('NaN')
  })

  it('wraps long titles and marks cut text', () => {
    expect(wrapText('a b c d e f g h', 3, 2)).toEqual(['a b', 'c d…'])
  })

  it('projects points inside the box', () => {
    const project = makeProjector([[8, 68], [36, 97]], { x: 0, y: 0, w: 100, h: 100 })
    for (const point of [[8, 68], [36, 97], [20, 80]] as Array<[number, number]>) {
      const [x, y] = project(point)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(100)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(100)
    }
  })
})
