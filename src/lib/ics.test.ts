import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { UPCOMING_MILESTONES } from './countdown'
import { buildIcs, foldLine, icsEscape, milestoneFor } from './ics'

const NOW = new Date('2026-12-25T18:00:00Z')

describe('buildIcs', () => {
  const project = PROJECTS.find((p) => p.id === 'mahsr')!
  const milestone = milestoneFor('mahsr')!
  const ics = buildIcs(project, milestone, NOW)

  it('is an all-day event on the target date, ending the next day', () => {
    expect(ics).toContain('DTSTART;VALUE=DATE:20271231')
    expect(ics).toContain('DTEND;VALUE=DATE:20280101')
  })

  it('uses CRLF line endings and a stable UID', () => {
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR')
    expect(ics).toContain('UID:mahsr-20271231@bharatbuild-in.vercel.app')
    expect(ics).toContain('DTSTAMP:20261225T180000Z')
  })

  it('alerts at 9 AM IST the day before (15 hours before local midnight)', () => {
    expect(ics).toContain('TRIGGER:-PT15H')
  })

  it('says it is a target, not a confirmed date, and links back', () => {
    const unfolded = ics.replace(/\r\n /g, '')
    expect(unfolded).toContain('not a confirmed opening date')
    expect(unfolded).toContain('URL:https://bharatbuild.darshancalendar.workers.dev/p/mahsr')
  })

  it('keeps every line within 75 octets', () => {
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })

  it('handles a month-end date across a year boundary', () => {
    const p = PROJECTS.find((x) => x.id === 'delhi-phase-4')!
    const out = buildIcs(p, milestoneFor('delhi-phase-4')!, NOW)
    expect(out).toContain('DTSTART;VALUE=DATE:20271231')
    expect(out).toContain('DTEND;VALUE=DATE:20280101')
  })
})

describe('helpers', () => {
  it('escapes commas, semicolons and newlines', () => {
    expect(icsEscape('a,b;c\nd')).toBe('a\\,b\\;c\\nd')
  })

  it('folds long lines without splitting a character', () => {
    const folded = foldLine('DESCRIPTION:' + '₹'.repeat(40))
    expect(folded.replace(/\r\n /g, '')).toBe('DESCRIPTION:' + '₹'.repeat(40))
  })

  it('every milestone points to a real project', () => {
    const ids = new Set(PROJECTS.map((p) => p.id))
    for (const m of UPCOMING_MILESTONES) expect(ids.has(m.projectId)).toBe(true)
  })
})
