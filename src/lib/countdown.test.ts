import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { daysUntilInIst, formatCountdown, getUpcomingCountdowns } from './countdown'

describe('opening-soon countdown', () => {
  it('computes calendar day differences in IST', () => {
    const dec25IstEvening = new Date('2026-12-25T16:30:00Z') // 22:00 IST on 25 Dec 2026
    expect(daysUntilInIst('2027-01-31', dec25IstEvening)).toBe(37)
    expect(daysUntilInIst('2026-12-25', dec25IstEvening)).toBe(0)
  })

  it('formats short and long countdowns cleanly', () => {
    expect(formatCountdown(0)).toBe('Target window')
    expect(formatCountdown(1)).toBe('1 day')
    expect(formatCountdown(37)).toBe('37 days')
    expect(formatCountdown(249)).toBe('~8 mo (249d)')
  })

  it('returns sorted upcoming non-operational milestones', () => {
    const dec25 = new Date('2026-12-25T12:00:00Z')
    const items = getUpcomingCountdowns(PROJECTS, dec25, 5)
    expect(items.length).toBeGreaterThanOrEqual(4)
    expect(items[0].projectId).toBe('mumbai-line-4')
    for (let i = 1; i < items.length; i += 1) {
      expect(items[i].daysUntil).toBeGreaterThanOrEqual(items[i - 1].daysUntil)
    }
  })
})
