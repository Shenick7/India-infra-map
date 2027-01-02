import { describe, expect, it } from 'vitest'
import { INSTALL_JS, PRECACHE, appPage, offlinePage, serviceWorkerJs } from './installApp'
import { staticPaths } from './staticPages'
import { PROJECTS } from '../data/projects'
import manifestText from '../../public/manifest.webmanifest?raw'

describe('install as an app', () => {
  it('service worker and install script are valid JavaScript', () => {
    expect(() => new Function(serviceWorkerJs())).not.toThrow()
    expect(() => new Function(INSTALL_JS)).not.toThrow()
  })

  it('never caches other websites or sends anything', () => {
    const sw = serviceWorkerJs()
    expect(sw).toContain("url.origin!==self.location.origin")
    expect(sw).not.toMatch(/https?:\/\//)
    expect(sw).not.toContain('push')
  })

  it('precaches only pages the site builds', () => {
    const known = new Set(['/', '/near-me', '/transit', '/leaderboard', '/countdown', '/budget', '/vande-bharat', '/compare', '/search', '/quiz', '/kya-badla', '/offline', '/app', ...staticPaths(PROJECTS)])
    for (const p of PRECACHE.filter((x) => !/\.[a-z]+$/.test(x))) expect(known.has(p), p).toBe(true)
  })

  it('manifest is installable', () => {
    const m = JSON.parse(manifestText)
    expect(m.display).toBe('standalone')
    expect(m.start_url).toBe('/')
    expect(m.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true)
    expect(m.icons.some((i: { sizes: string }) => i.sizes === '192x192')).toBe(true)
    expect(m.description).toContain('A Shenick Jain Product')
  })

  it('app and offline pages carry the signature and say what works offline', () => {
    expect(appPage()).toContain('A Shenick Jain Product')
    expect(appPage()).toContain('What works offline')
    expect(offlinePage()).toContain('You are offline')
  })
})
