import { describe, expect, it } from 'vitest'
import { BUDGET_2027, BUDGET_COLUMNS, BUDGET_DOCS, BUDGET_LINES, GOV_TOTALS, MINISTRIES, SPEECH_2026 } from '../data/budget'
import { PROJECTS } from '../data/projects'
import { budgetBody, budgetPage, changeText, crore, docById } from './budget'

function text(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

describe('Budget data', () => {
  it('cites only the official Budget site over https', () => {
    for (const d of BUDGET_DOCS) {
      const url = new URL(d.url)
      expect(url.protocol).toBe('https:')
      expect(url.hostname).toBe('www.indiabudget.gov.in')
    }
  })

  it('points every figure at a listed document', () => {
    for (const row of [...GOV_TOTALS, ...MINISTRIES, ...BUDGET_LINES]) expect(() => docById(row.doc)).not.toThrow()
  })

  it('keeps capital within the total for every ministry and year', () => {
    for (const m of MINISTRIES) {
      for (const c of BUDGET_COLUMNS) {
        const t = m.total[c.key]
        const k = m.capital[c.key]
        if (t !== undefined && k !== undefined) expect(k).toBeLessThanOrEqual(t)
      }
    }
  })

  it('leaves the Budget 2027-28 column empty until the Budget is presented', () => {
    if (BUDGET_2027.presentedOn === null) {
      for (const row of [...GOV_TOTALS.map((g) => g.values), ...MINISTRIES.flatMap((m) => [m.total, m.capital]), ...BUDGET_LINES.map((l) => l.values)]) {
        expect(row.be2728).toBeUndefined()
      }
      expect(BUDGET_2027.speech).toHaveLength(0)
    }
  })

  it('links only to projects that exist', () => {
    const ids = new Set(PROJECTS.map((p) => p.id))
    for (const l of BUDGET_LINES) for (const id of l.projectIds ?? []) expect(ids.has(id)).toBe(true)
  })

  it('has the nine infrastructure ministries and departments once each', () => {
    expect(new Set(MINISTRIES.map((m) => m.demand)).size).toBe(MINISTRIES.length)
    expect(MINISTRIES).toHaveLength(9)
    expect(SPEECH_2026.length).toBeGreaterThan(0)
  })
})

describe('Budget page', () => {
  it('formats crore without rounding', () => {
    expect(crore(281377.32)).toBe('₹2,81,377.32')
    expect(crore(5347315)).toBe('₹53,47,315')
  })

  it('describes a change between two printed estimates', () => {
    expect(changeText({ be2526: 100, be2627: 110 })).toBe('Up ₹10 crore (10%) on last Budget')
    expect(changeText({ be2526: 100, be2627: 90 })).toBe('Down ₹10 crore (10%) on last Budget')
    expect(changeText({ be2627: 90 })).toBe('')
  })

  it('shows a countdown and an empty Budget day column before 1 Feb', () => {
    const html = budgetBody('2026-12-31')
    expect(html).toContain('data-countdown="2027-02-01"')
    expect(text(html)).toContain('32 days to the Union Budget 2027-28')
    expect(text(html)).toContain('Fills on Budget day')
  })

  it('carries the signature line and links each figure to its document', () => {
    const html = budgetPage('2026-12-31')
    expect(html).toContain('A Shenick Jain Product')
    expect(html).toContain('Aaj aur kal, ek jagah')
    expect(html).toContain('href="https://www.indiabudget.gov.in/doc/eb/sbe85.pdf"')
    expect(text(html)).toContain('₹2,81,377.32')
  })
})
