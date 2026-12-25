import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { directoryBody, escapeHtml, insightsBody } from './staticPages'
import { sitemapXml } from './pages'

describe('static directory and insights pages', () => {
  it('directory lists every project with a link and honest gaps', () => {
    const html = directoryBody(PROJECTS)
    for (const project of PROJECTS) {
      expect(html).toContain(`href="/p/${project.id}"`)
      expect(html).toContain(escapeHtml(project.name))
    }
    expect(html).toContain('not publicly verified')
    expect(html).not.toContain('<script')
  })

  it('insights shows computed totals and the transparency limits', () => {
    const html = insightsBody(PROJECTS)
    expect(html).toContain(`${PROJECTS.length} flagship projects`)
    expect(html).toContain('not state rankings')
    expect(html).toContain('not publicly verified')
    expect(html).toContain('Maharashtra')
  })

  it('sitemap includes directory and insights', () => {
    const xml = sitemapXml(PROJECTS)
    expect(xml).toContain('https://bharatbuild-in.vercel.app/projects')
    expect(xml).toContain('https://bharatbuild-in.vercel.app/insights')
    expect(xml.match(/<url>/g)?.length).toBe(1 + 2 + 12 + PROJECTS.length)
  })

  it('escapes html in dataset text', () => {
    expect(escapeHtml('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  })
})
