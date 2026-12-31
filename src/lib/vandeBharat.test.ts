import { describe, expect, it } from 'vitest'
import { NAMO_BHARAT, VB_ANNOUNCED, VB_LAUNCHES, VB_LAUNCH_BY_NUMBER, VB_SOURCES, VB_TOTALS, allServices } from '../data/vandeBharat'
import { VB_CHAIR_CAR_AS_ON_2026_08_05 } from '../data/vandeBharatList'
import { PROJECTS } from '../data/projects'
import { reconcile, vandeBharatPage } from './vandeBharatPage'

const OFFICIAL = [/(^|\.)pib\.gov\.in$/, /(^|\.)sansad\.in$/, /\.gov\.in$/]

describe('Vande Bharat data', () => {
  it('copies the full 5 Aug 2026 list: 81 chair car pairs with unique train numbers', () => {
    expect(VB_CHAIR_CAR_AS_ON_2026_08_05.length).toBe(81)
    const nums = VB_CHAIR_CAR_AS_ON_2026_08_05.map(([n]) => n)
    expect(new Set(nums).size).toBe(81)
    for (const n of nums) expect(n).toMatch(/^\d{5}\/\d{5}$/)
  })

  it('uses only official https sources', () => {
    for (const s of Object.values(VB_SOURCES)) {
      const u = new URL(s.url)
      expect(u.protocol).toBe('https:')
      expect(OFFICIAL.some((re) => re.test(u.hostname))).toBe(true)
    }
  })

  it('points every date at a known source, never later than the source', () => {
    const check = (date: string, source: string) => {
      const s = VB_SOURCES[source]
      expect(s).toBeTruthy()
      expect(date <= s.date).toBe(true)
    }
    for (const e of VB_LAUNCHES) check(e.date, e.source)
    for (const v of Object.values(VB_LAUNCH_BY_NUMBER)) check(v.date, v.source)
    for (const e of NAMO_BHARAT.corridor.events) check(e.date, e.source)
    for (const e of NAMO_BHARAT.rapidRail.events) check(e.date, e.source)
    for (const a of VB_ANNOUNCED) expect(VB_SOURCES[a.source]).toBeTruthy()
  })

  it('links launch dates only to train numbers in the official list', () => {
    const nums = new Set(VB_CHAIR_CAR_AS_ON_2026_08_05.map(([n]) => n))
    for (const n of Object.keys(VB_LAUNCH_BY_NUMBER)) expect(nums.has(n)).toBe(true)
  })

  it('names as many services as the Railways count', () => {
    const r = reconcile()
    expect(r.chairPairs * 2).toBe(VB_TOTALS.chairCar)
    expect(r.sleeperPairs * 2).toBe(VB_TOTALS.sleeper)
    expect(r.matches).toBe(true)
  })

  it('links to a project that exists', () => {
    expect(PROJECTS.some((p) => p.id === NAMO_BHARAT.corridor.projectId)).toBe(true)
  })
})

describe('Vande Bharat page', () => {
  const html = vandeBharatPage()
  it('lists every service and says when a date is not linked', () => {
    expect((html.match(/<tr data-q=/g) ?? []).length).toBe(allServices().length)
    const undated = allServices().filter((s) => !s.launch).length
    expect((html.match(/Not linked to a release yet/g) ?? []).length).toBe(undated)
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('That matches the Railways’ own count')
  })
})
