import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../data/projects'
import { RECORDS } from '../data/records'
import { QUIZ_JS, QUIZ_PICK_JS, QUIZ_SIZE, quizJson, quizPage, quizPick, quizPool, quizWeek, weeklyQuestions } from './quiz'

const pool = quizPool(PROJECTS)
const officialUrls = new Set([
  ...Object.values(RECORDS).flatMap((r) => r.sources.filter((s) => s.official).map((s) => s.url)),
  'https://pib.gov.in/PressReleasePage.aspx?PRID=2355883',
])

type Helpers = {
  quizWeek: (ms: number) => string
  quizPick: (pool: unknown[], week: string, n: number) => number[]
}
// The browser copy of the pick, run here to prove it matches the build-time one.
const browser = new Function(`${QUIZ_PICK_JS}\nreturn { quizWeek: quizWeek, quizPick: quizPick }`)() as Helpers

function text(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

describe('weekly quiz', () => {
  it('has a pool of at least 30 questions with unique ids', () => {
    expect(pool.length).toBeGreaterThanOrEqual(30)
    expect(new Set(pool.map((q) => q.id)).size).toBe(pool.length)
    expect(new Set(pool.map((q) => q.kind)).size).toBeGreaterThanOrEqual(4)
  })

  it('every correct answer is among its options, and options are unique', () => {
    for (const q of pool) {
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(3)
      expect(new Set(q.options).size, q.id).toBe(q.options.length)
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0)
      expect(q.options[q.answer], q.id).toBeDefined()
    }
  })

  it('cites only official sources that are already in the site’s records', () => {
    for (const q of pool) {
      expect(q.source.official, q.id).toBe(true)
      expect(officialUrls.has(q.source.url), q.id).toBe(true)
      expect(q.page.href, q.id).toMatch(/^\/(projects|transit|leaderboard)\b/)
    }
  })

  it('works out the ISO week by the calendar in India', () => {
    expect(quizWeek(new Date('2027-01-01T06:30:00Z'))).toBe('2026-W53')
    expect(quizWeek(new Date('2027-01-03T18:29:00Z'))).toBe('2026-W53') // 23:59 IST Sunday
    expect(quizWeek(new Date('2027-01-03T18:31:00Z'))).toBe('2027-W01') // 00:01 IST Monday
    expect(quizWeek(new Date('2026-06-15T06:30:00Z'))).toBe('2026-W25')
    for (const iso of ['2025-12-29T00:00:00Z', '2027-01-03T18:31:00Z', '2026-03-01T10:00:00Z', '2028-12-31T20:00:00Z']) {
      expect(browser.quizWeek(new Date(iso).getTime())).toBe(quizWeek(new Date(iso)))
    }
  })

  it('picks the same five distinct questions for a week, in the browser too', () => {
    const json = quizJson(pool)
    for (const week of ['2026-W53', '2027-W01', '2027-W05', '2027-W30']) {
      const a = quizPick(json, week)
      expect(a).toEqual(quizPick(json, week))
      expect(a).toHaveLength(QUIZ_SIZE)
      expect(new Set(a).size).toBe(QUIZ_SIZE)
      expect(new Set(a.map((i) => pool[i].subject)).size).toBe(QUIZ_SIZE)
      expect(browser.quizPick(json, week, QUIZ_SIZE)).toEqual(a)
    }
  })

  it('gives different weeks different sets', () => {
    const json = quizJson(pool)
    const a = quizPick(json, '2027-W01').sort().join()
    const b = quizPick(json, '2027-W02').sort().join()
    expect(a).not.toBe(b)
    const sets = new Set(Array.from({ length: 20 }, (_, w) => quizPick(json, `2027-W${String(w + 1).padStart(2, '0')}`).sort().join()))
    expect(sets.size).toBeGreaterThan(15)
  })

  it('renders the week’s questions with answers that work without JavaScript', () => {
    const now = new Date('2027-01-05T06:30:00Z')
    const html = quizPage(PROJECTS, now)
    const t = text(html)
    expect(t).toContain('A Shenick Jain Product')
    expect(t).toContain('Aaj aur kal, ek jagah')
    expect(html).toContain('id="quiz-pool"')
    expect(html).not.toMatch(/\son[a-z]+=/)
    for (const q of weeklyQuestions(pool, now)) {
      expect(html).toContain(q.source.url.replace(/&/g, '&amp;'))
      expect(html).toContain(`href="${q.page.href}"`)
    }
    expect((html.match(/<details>/g) ?? []).length).toBe(QUIZ_SIZE)
    const embedded = JSON.parse(html.split('id="quiz-pool">')[1].split('</script>')[0])
    expect(embedded).toHaveLength(pool.length)
  })

  it('shares only the score and the page URL', () => {
    expect(QUIZ_JS).toContain("navigator.share({text:text})")
    expect(QUIZ_JS).toContain("'I scored '+score+'/'+picked.length+' on the Bharat Build weekly quiz. '+url")
    expect(QUIZ_JS).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML/)
  })

  it('never cites a news outlet, even one flagged official', () => {
    for (const q of quizPool(PROJECTS)) expect(q.source.url).not.toMatch(/newsonair\.gov\.in/)
  })
})
