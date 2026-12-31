import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import {
  containsWords,
  filterProjects,
  formatHours,
  hasTimeComparison,
  hoursSaved,
  listSummary,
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

  it('matches whole words so Pune does not pull in Poonamallee descriptions', () => {
    const pune = PROJECTS.filter((p) => matchesSearch(p, 'Pune'))
    expect(pune.map((p) => p.id)).toContain('pune-line-3')
    expect(pune.some((p) => p.id === 'chennai-c4')).toBe(false)
    expect(pune.some((p) => p.stops.some((stop) => /poonamallee/i.test(stop)))).toBe(false)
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
  it('builds a summary with time saved, a link back and the credit', () => {
    const project = PROJECTS.find((item) => item.id === 'bengaluru-chennai-expressway')
    expect(project).toBeDefined()
    const text = formatShareText(project!)
    expect(text).toContain('Bengaluru–Chennai Expressway')
    expect(text).toContain('6h 30m → 3h · Saves ~3h 30m (est.)')
    expect(text).toContain('https://bharatbuild.darshancalendar.workers.dev/p/bengaluru-chennai-expressway')
    expect(text).toContain('Bharat Build — A Shenick Jain Product')
    expect(text).toContain('NHAI')
  })

  it('calls bridges bridges and skips time lines without a sourced comparison', () => {
    const pamban = PROJECTS.find((item) => item.id === 'pamban-bridge')!
    const text = formatShareText(pamban)
    expect(text).toContain('Bridge · Operational')
    expect(text).not.toContain('Airport')
    expect(text).not.toContain('Saves')
  })

  it('does not repeat the Planned status', () => {
    const hsr = PROJECTS.find((item) => item.id === 'delhi-varanasi-hsr')!
    expect(formatShareText(hsr)).not.toContain('Planned · Planned')
  })
})

describe('city matching uses whole words and sensible radii', () => {
  const ids = (cityId: string) => projectsNearCity(PROJECTS, cityId).map((p) => p.id)

  it('does not put Chennai projects under Pune because of "Poonamallee"', () => {
    const pune = ids('pune')
    expect(pune).toContain('pune-line-3')
    expect(pune).not.toContain('chennai-c4')
    expect(pune).not.toContain('chennai-mysuru-hsr')
  })

  it('does not put Mumbai city roads under Pune', () => {
    const pune = ids('pune')
    expect(pune).not.toContain('atal-setu')
    expect(pune).not.toContain('coastal-road-mumbai')
    expect(ids('mumbai')).toEqual(expect.arrayContaining(['atal-setu', 'coastal-road-mumbai', 'mahsr']))
  })

  it('does not put Chennai Metro under Ambur because of "Perambur"', () => {
    const ambur = ids('ambur')
    expect(ambur).toContain('bengaluru-chennai-expressway')
    expect(ambur).not.toContain('chennai-c3')
    expect(ambur).not.toContain('bengaluru-mysuru-expressway')
  })

  it('matches whole words only', () => {
    expect(containsWords('Poonamallee Bypass', 'poona')).toBe(false)
    expect(containsWords('Perambur', 'ambur')).toBe(false)
    expect(containsWords('Ambur / Vellore', 'Vellore')).toBe(true)
    expect(containsWords('Delhi-NCR', 'Delhi')).toBe(true)
  })

  it('every city finds at least one project', () => {
    for (const cityId of ['bengaluru', 'mumbai', 'delhi', 'chennai', 'hyderabad', 'kolkata', 'pune', 'ahmedabad', 'lucknow', 'jaipur', 'kochi', 'ambur']) {
      expect(ids(cityId).length).toBeGreaterThan(0)
    }
  })
})

describe('time saved', () => {
  it('is 0 and hidden from lists when no like-for-like comparison is sourced', () => {
    const vizag = PROJECTS.find((p) => p.id === 'bhogapuram-airport')!
    expect(hasTimeComparison(vizag)).toBe(false)
    expect(hoursSaved(vizag)).toBe(0)
    expect(listSummary(vizag)).toBe('Operational')
  })

  it('compares the bullet train with the fastest train today', () => {
    const mahsr = PROJECTS.find((p) => p.id === 'mahsr')!
    expect(formatHours(hoursSaved(mahsr))).toBe('3h 18m')
    expect(listSummary(mahsr)).toBe('Saves ~3h 18m (est.) · Under Construction')
  })

  it('formats hours and minutes', () => {
    expect(formatHours(0.5)).toBe('30m')
    expect(formatHours(2)).toBe('2h')
    expect(formatHours(5.42)).toBe('5h 25m')
  })
})

describe('share links', () => {
  it('includes the site deep link in text and targets', async () => {
    const { formatShareText, projectUrl, shareTargets } = await import('./share')
    const project = PROJECTS[0]
    expect(projectUrl(project)).toBe(`https://bharatbuild.darshancalendar.workers.dev/p/${project.id}`)
    const text = formatShareText(project)
    expect(text).toContain(projectUrl(project))
    expect(decodeURIComponent(shareTargets(text).whatsapp)).toContain(projectUrl(project))
    expect(decodeURIComponent(shareTargets(text).x)).toContain(projectUrl(project))
  })
  it('empty filter combination returns no projects', () => {
    expect(filterProjects(PROJECTS, { category: 'all', status: 'all', year: 'all', query: 'zzzznope', cityId: null })).toEqual([])
  })
})
