import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import {
  filterProjects,
  hoursSaved,
  matchesSearch,
  matchesYear,
  projectsNearCity,
} from './filters'
import { formatShareText } from './share'

describe('city proximity filter', () => {
  it('returns Bengaluru projects ranked by hours saved', () => {
    const nearby = projectsNearCity(PROJECTS, 'bengaluru')
    expect(nearby.length).toBeGreaterThan(3)
    expect(nearby.some((project) => project.id === 'bengaluru-chennai-expressway')).toBe(
      true,
    )
    expect(nearby.some((project) => project.id === 'namma-blue')).toBe(true)
    for (let i = 1; i < nearby.length; i += 1) {
      expect(hoursSaved(nearby[i - 1])).toBeGreaterThanOrEqual(hoursSaved(nearby[i]))
    }
  })

  it('includes Jewar when exploring Delhi-NCR', () => {
    const nearby = projectsNearCity(PROJECTS, 'delhi')
    expect(nearby.some((project) => project.id === 'jewar-airport')).toBe(true)
    expect(nearby.some((project) => project.id === 'delhi-mumbai-expressway')).toBe(true)
  })
})

describe('search filter', () => {
  it('finds Jewar, Chennai and bullet train projects', () => {
    expect(PROJECTS.filter((p) => matchesSearch(p, 'Jewar')).map((p) => p.id)).toContain(
      'jewar-airport',
    )
    expect(
      PROJECTS.filter((p) => matchesSearch(p, 'Chennai')).some(
        (p) => p.id === 'bengaluru-chennai-expressway',
      ),
    ).toBe(true)
    const bullet = PROJECTS.filter((p) => matchesSearch(p, 'Bullet'))
    expect(bullet.length).toBeGreaterThan(0)
    expect(bullet.every((p) => p.category === 'hsr')).toBe(true)
  })
})

describe('year filter', () => {
  it('shows only open projects for Open Now', () => {
    const open = PROJECTS.filter((project) => matchesYear(project, 'open'))
    expect(open.every((project) => project.status === 'Operational' || project.status === 'Partially Open')).toBe(
      true,
    )
    expect(open.some((project) => project.id === 'ganga-expressway')).toBe(true)
    expect(open.some((project) => project.id === 'mahsr')).toBe(false)
  })

  it('lights up 2027 openings on top of already-open corridors', () => {
    const by2027 = PROJECTS.filter((project) => matchesYear(project, '2027'))
    expect(by2027.some((project) => project.id === 'mahsr')).toBe(true)
    expect(by2027.some((project) => project.id === 'ganga-expressway')).toBe(true)
    expect(by2027.some((project) => project.id === 'delhi-varanasi-hsr')).toBe(false)
  })
})

describe('combined filters', () => {
  it('narrows expressways under construction', () => {
    const result = filterProjects(PROJECTS, {
      category: 'expressway',
      status: 'Under Construction',
      year: 'all',
      query: '',
      cityId: null,
    })
    expect(result.every((project) => project.category === 'expressway')).toBe(true)
    expect(result.every((project) => project.status === 'Under Construction')).toBe(true)
  })
})

describe('share formatter', () => {
  it('builds a punchy summary with time saved and credit', () => {
    const project = PROJECTS.find((item) => item.id === 'bengaluru-chennai-expressway')
    expect(project).toBeDefined()
    const text = formatShareText(project!)
    expect(text).toContain('Bengaluru–Chennai Expressway')
    expect(text).toContain('Saves 3h 30m')
    expect(text).toContain('India Infra Map — A Shenick Jain Product')
    expect(text).toContain('NHAI')
  })
})

describe('share links', () => {
  it('includes the site deep link in text and targets', async () => {
    const { formatShareText, projectUrl, shareTargets } = await import('./share')
    const project = PROJECTS[0]
    expect(projectUrl(project)).toBe(`https://india-infra-map.vercel.app/?project=${project.id}`)
    expect(formatShareText(project)).toContain(projectUrl(project))
    expect(decodeURIComponent(shareTargets(project).whatsapp)).toContain(projectUrl(project))
    expect(decodeURIComponent(shareTargets(project).x)).toContain(projectUrl(project))
  })
  it('empty filter combination returns no projects', () => {
    expect(filterProjects(PROJECTS, { category: 'all', status: 'all', year: 'all', query: 'zzzznope', cityId: null })).toEqual([])
  })
})
