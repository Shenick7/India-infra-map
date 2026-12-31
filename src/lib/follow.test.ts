import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { atomFeed, changesBetween, feeds, followData, followPage, FOLLOW_JS, snapshot } from './follow'
import { projectPage } from './staticPages'

describe('Follow a project', () => {
  it('snapshots every project with status, target and check date', () => {
    const data = followData(PROJECTS)
    expect(data.projects).toHaveLength(PROJECTS.length)
    for (const p of data.projects) {
      expect(p.status).toBeTruthy()
      expect(p.target).toBeTruthy()
      expect(p.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(p.path).toBe(`/projects/${p.id}`)
    }
  })

  it('names only what changed', () => {
    const a = { status: 'Under Construction', target: 'Dec 2027' }
    expect(changesBetween(a, a)).toEqual([])
    expect(changesBetween(a, { status: 'Partially Open', target: 'Dec 2027' })).toEqual(['Status: Under Construction → Partially Open'])
    expect(changesBetween(a, { status: 'Under Construction', target: 'Mar 2028' })).toEqual(['Target: Dec 2027 → Mar 2028'])
  })

  it('writes a valid-looking Atom feed per project plus one for all', () => {
    const all = feeds(PROJECTS)
    expect(all).toHaveLength(PROJECTS.length + 1)
    const one = atomFeed([snapshot(PROJECTS[0])], 'T & <x>', '/feeds/x.xml')
    expect(one).toContain('<feed xmlns="http://www.w3.org/2005/Atom">')
    expect(one).toContain('T &amp; &lt;x&gt;')
    expect(one).toContain('#checked-')
    expect((one.match(/<entry>/g) ?? []).length).toBe(1)
  })

  it('puts a Follow button and a feed link on project pages', () => {
    const html = projectPage(PROJECTS[0])
    expect(html).toContain(`data-follow="${PROJECTS[0].id}"`)
    expect(html).toContain(`/feeds/${PROJECTS[0].id}.xml`)
  })

  it('says plainly that nothing about the visitor is stored', () => {
    const html = followPage(PROJECTS)
    expect(html).toContain('Nothing about you is stored.')
    expect(html).toContain('A Shenick Jain Product')
  })

  it('keeps the list in the browser and sends it nowhere', () => {
    expect(FOLLOW_JS).toContain('localStorage')
    expect(FOLLOW_JS).not.toMatch(/method\s*:\s*['"]POST/i)
    expect(FOLLOW_JS).not.toMatch(/https?:\/\//)
  })
})
