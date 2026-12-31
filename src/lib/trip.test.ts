import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { checkTrip, formatTripShareText } from './trip'

describe('From -> To trip checker', () => {
  it('finds bullet train for Mumbai -> Ahmedabad and both MAHSR + DME for Mumbai -> Vadodara', () => {
    const m2a = checkTrip(PROJECTS, 'mumbai', 'ahmedabad')
    expect(m2a).not.toBeNull()
    expect(m2a!.matches.map((p) => p.id)).toContain('mahsr')
    expect(m2a!.maxHoursSaved).toBeGreaterThan(0)

    const m2v = checkTrip(PROJECTS, 'mumbai', 'vadodara')
    expect(m2v).not.toBeNull()
    expect(m2v!.matches.map((p) => p.id)).toContain('mahsr')
    expect(m2v!.matches.map((p) => p.id)).toContain('delhi-mumbai-expressway')
  })

  it('finds Delhi-Mumbai Expressway for Delhi -> Mumbai', () => {
    const res = checkTrip(PROJECTS, 'delhi', 'mumbai')
    expect(res).not.toBeNull()
    expect(res!.matches.map((p) => p.id)).toContain('delhi-mumbai-expressway')
    expect(res!.maxHoursSaved).toBe(12)
  })

  it('finds Bengaluru-Chennai Expressway and HSR for Bengaluru -> Chennai', () => {
    const res = checkTrip(PROJECTS, 'bengaluru', 'chennai')
    expect(res).not.toBeNull()
    const ids = res!.matches.map((p) => p.id)
    expect(ids).toContain('bengaluru-chennai-expressway')
    expect(ids).toContain('chennai-mysuru-hsr')
  })

  it('returns null when origin and destination are identical or unknown', () => {
    expect(checkTrip(PROJECTS, 'delhi', 'delhi')).toBeNull()
    expect(checkTrip(PROJECTS, 'unknown', 'delhi')).toBeNull()
  })

  it('formats a concise share summary with site link', () => {
    const res = checkTrip(PROJECTS, 'delhi', 'dehradun')!
    const text = formatTripShareText(res)
    expect(text).toContain('Delhi-NCR → Dehradun')
    expect(text).toContain('Delhi–Dehradun Expressway')
    expect(text).toContain('on Bharat Build')
    expect(text).toContain('https://bharatbuild.darshancalendar.workers.dev')
  })
})
