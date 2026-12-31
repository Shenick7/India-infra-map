import { describe, expect, it } from 'vitest'
import { CHANGE_LABEL, EDITIONS } from '../data/kyaBadla'
import { PROJECTS } from '../data/projects'
import { editionPath, editionRange, kyaBadlaPages, latestEdition, whatsappText } from './kyaBadla'
import { SITE_URL } from './share'

const OFFICIAL_HOSTS = [/(^|\.)pib\.gov\.in$/, /\.gov\.in$/, /\.nic\.in$/, /(^|\.)sansad\.in$/, /(^|\.)indianrailways\.gov\.in$/]

function text(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

describe('Kya badla data', () => {
  it('has editions that do not overlap and are internally sane', () => {
    const sorted = [...EDITIONS].sort((a, b) => a.from.localeCompare(b.from))
    for (const [i, e] of sorted.entries()) {
      expect(e.from <= e.to).toBe(true)
      expect(e.checkedOn >= e.to || e.checkedOn >= e.from).toBe(true)
      if (i > 0) expect(sorted[i - 1].to < e.from).toBe(true)
      expect(e.items.length).toBeGreaterThan(0)
    }
  })

  it('uses only official https sources, posted no later than the check date', () => {
    for (const e of EDITIONS) {
      for (const item of e.items) {
        const url = new URL(item.source.url)
        expect(url.protocol).toBe('https:')
        expect(OFFICIAL_HOSTS.some((re) => re.test(url.hostname))).toBe(true)
        expect(item.source.published <= e.checkedOn).toBe(true)
        if (item.eventDate) expect(item.eventDate.slice(0, item.eventDate.length) <= e.checkedOn).toBe(true)
        expect(CHANGE_LABEL[item.kind]).toBeTruthy()
      }
    }
  })

  it('links only to projects that exist', () => {
    const ids = new Set(PROJECTS.map((p) => p.id))
    for (const e of EDITIONS) for (const item of e.items) if (item.projectId) expect(ids.has(item.projectId)).toBe(true)
  })
})

describe('Kya badla pages', () => {
  const pages = kyaBadlaPages()
  const latest = latestEdition()

  it('makes the latest page plus one page per edition', () => {
    expect(pages[0].path).toBe('/kya-badla')
    expect(pages.length).toBe(EDITIONS.length + 1)
    expect(pages.map((p) => p.path)).toContain(editionPath(latest))
  })

  it('shows every item with its official source and the signature', () => {
    const html = pages[0].html
    for (const item of latest.items) {
      expect(text(html)).toContain(item.title)
      expect(html).toContain(item.source.url.replace(/&/g, '&amp;'))
    }
    expect(html).toContain('A Shenick Jain Product')
    expect(text(html)).toContain('only from official releases')
  })

  it('says so when a release gives no date', () => {
    const undated = latest.items.filter((i) => !i.eventDate).length
    expect((pages[0].html.match(/Release gives no date for this/g) ?? []).length).toBe(undated)
  })

  it('formats the date range', () => {
    expect(editionRange({ from: '2026-12-21', to: '2026-12-31', checkedOn: '2026-12-31', items: [] })).toBe('21–31 Dec 2026')
    expect(editionRange({ from: '2026-12-28', to: '2027-01-03', checkedOn: '2027-01-04', items: [] })).toBe('28 Dec 2026 – 3 Jan 2027')
  })

  it('writes share text with only Bharat Build’s own link', () => {
    const t = whatsappText(latest)
    const links = t.match(/https?:\/\/\S+/g) ?? []
    expect(links).toEqual([`${SITE_URL}${editionPath(latest)}`])
    expect(t).toContain('A Shenick Jain Product')
    expect(t.length).toBeLessThan(1200)
  })
})
