import { describe, expect, it } from 'vitest'
import { OPENING_DATES } from '../data/openingDates'
import { PROJECTS } from '../data/projects'
import { recordFor, sourceById } from './insights'
import { COUNTDOWN_JS, countdownPage, countdownText, countdowns, deadlineLabel, projectCountdownSection } from './openingCountdown'

const at = (iso: string) => new Date(`${iso}T06:30:00Z`) // 12:00 IST

describe('countdown to opening', () => {
  it('uses only official dates that are already in the project record', () => {
    for (const d of OPENING_DATES) {
      const project = PROJECTS.find((p) => p.id === d.projectId)
      expect(project, d.projectId).toBeDefined()
      const record = recordFor(project!)
      expect(sourceById(record, d.source)?.official, d.projectId).toBe(true)
      const texts = [record.originalTarget?.text, record.latestTarget?.text, ...record.milestones.map((m) => m.label)]
      expect(texts, d.projectId).toContain(d.stated)
      expect(d.deadline).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('counts days by the date in India and switches to Date missed', () => {
    expect(countdownText(10)).toBe('10 days left')
    expect(countdownText(1)).toBe('1 day left')
    expect(countdownText(0)).toBe('Last day today')
    expect(countdownText(-1)).toBe('Date missed')
    const dec31 = countdowns(PROJECTS, at('2026-12-31')).find((c) => c.projectId === 'delhi-phase-4')!
    expect(dec31.state).toBe('today')
    const jan1 = countdowns(PROJECTS, at('2027-01-01')).find((c) => c.projectId === 'delhi-phase-4')!
    expect(jan1.state).toBe('missed')
    // 23:00 IST on 31 Dec is still the last day; 00:30 IST on 1 Jan is missed.
    expect(countdowns(PROJECTS, new Date('2026-12-31T17:30:00Z')).find((c) => c.projectId === 'delhi-phase-4')!.days).toBe(0)
    expect(countdowns(PROJECTS, new Date('2026-12-31T19:00:00Z')).find((c) => c.projectId === 'delhi-phase-4')!.days).toBe(-1)
  })

  it('labels how precise the official date is', () => {
    expect(deadlineLabel({ deadline: '2026-12-31', precision: 'month' })).toBe('end of Dec 2026')
    expect(deadlineLabel({ deadline: '2027-12-31', precision: 'year' })).toBe('end of 2027')
  })

  it('shows no countdown on a project without an official date', () => {
    expect(projectCountdownSection(PROJECTS.find((p) => p.id === 'mahsr')!)).toBe('')
    expect(projectCountdownSection(PROJECTS.find((p) => p.id === 'chennai-c3')!, at('2027-01-01'))).toContain('364 days left')
  })

  it('lists every not-yet-open project on the page, with or without a date', () => {
    const html = countdownPage(PROJECTS, at('2027-01-01'))
    for (const p of PROJECTS.filter((x) => x.status !== 'Operational')) expect(html).toContain(`href="/projects/${p.id}"`)
    expect(html).toContain('A Shenick Jain Product')
  })

  it('browser script is valid JavaScript', () => {
    expect(() => new Function(COUNTDOWN_JS)).not.toThrow()
  })
})
