import { describe, expect, it } from 'vitest'
import { METRO_LENGTH, METRO_LENGTH_SOURCE } from '../data/metroLength'
import { PROJECTS } from '../data/projects'
import { delayInfo, recordFor } from './insights'
import { leaderboardPage, metroByState, ranks, sumKm } from './leaderboard'

function text(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

describe('state leaderboard', () => {
  it('adds km figures exactly', () => {
    expect(sumKm([120.7, 40.022, 56.56])).toBe(217.282)
  })

  it('city figures add up to the reported national total', () => {
    expect(Math.round(sumKm(METRO_LENGTH.map((r) => r.km)))).toBe(METRO_LENGTH_SOURCE.totalKm)
  })

  it('never gives a shared figure to one state', () => {
    const { ranked, unsplit } = metroByState()
    expect(unsplit).toEqual(['Delhi', 'Haryana', 'Uttar Pradesh'])
    for (const s of ranked) expect(unsplit).not.toContain(s.state)
    expect(ranked[0]).toMatchObject({ state: 'Maharashtra', km: 217.282 })
  })

  it('ties share a rank', () => {
    expect(ranks([5, 3, 3, 1])).toEqual([1, 2, 2, 4])
  })

  it('cites the official source and counts only sourced delays', () => {
    const html = leaderboardPage(PROJECTS)
    expect(html).toContain(METRO_LENGTH_SOURCE.url)
    expect(text(html)).toContain('A Shenick Jain Product')
    const delayed = PROJECTS.filter((p) => delayInfo(recordFor(p)))
    const section = html.split('id="lb-late"')[1]
    for (const p of delayed) expect(section).toContain(`href="/projects/${p.id}"`)
    const notDelayed = PROJECTS.filter((p) => !delayInfo(recordFor(p)))
    for (const p of notDelayed) expect(section).not.toContain(`href="/projects/${p.id}"`)
  })
})
