import { describe, expect, it } from 'vitest'
import { METRO_LENGTH, METRO_LENGTH_SOURCE } from '../data/metroLength'
import { PROJECTS } from '../data/projects'
import { leaderboardPage, metroByState, officiallyDelayed, officiallyOpen, ranks, sumKm } from './leaderboard'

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

  it('uses official sources only', () => {
    const html = leaderboardPage(PROJECTS)
    expect(METRO_LENGTH_SOURCE.url).toMatch(/^https:\/\/pib\.gov\.in\//)
    expect(html).toContain(METRO_LENGTH_SOURCE.url)
    expect(text(html)).toContain('A Shenick Jain Product')
    const done = html.split('id="lb-done"')[1].split('id="lb-late"')[0]
    const table = done.split('<tbody>')[1].split('</tbody>')[0]
    for (const p of PROJECTS) expect(table.includes(`href="/projects/${p.id}"`)).toBe(officiallyOpen(p))
    const late = html.split('id="lb-late"')[1]
    for (const p of PROJECTS.filter((x) => !officiallyDelayed(x))) expect(late.split('</section>')[0]).not.toContain(`href="/projects/${p.id}"`)
  })
})
