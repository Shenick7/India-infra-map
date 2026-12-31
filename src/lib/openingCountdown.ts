/**
 * Countdown to opening: days left to each official opening date, switching to "Date missed"
 * once the date has passed while the project is still not fully open. The numbers are worked
 * out at build time and again in the browser every day (STATIC_JS reads data-deadline), always
 * by the calendar in India (IST).
 */
import { OPENING_DATES, type OpeningDate } from '../data/openingDates'
import type { Project, SourceRef } from '../data/types'
import { daysUntilInIst } from './countdown'
import { formatDate, recordFor, sourceById } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout, statusBadge } from './staticPages'

export const countdownPath = '/countdown'

export interface Countdown extends OpeningDate {
  project: Project
  sourceRef: SourceRef
  days: number
  state: 'counting' | 'today' | 'missed'
}

export function deadlineLabel(d: Pick<OpeningDate, 'deadline' | 'precision'>): string {
  if (d.precision === 'day') return formatDate(d.deadline)
  if (d.precision === 'month') return `end of ${formatDate(d.deadline.slice(0, 7))}`
  return `end of ${d.deadline.slice(0, 4)}`
}

export function countdownState(days: number): Countdown['state'] {
  return days > 0 ? 'counting' : days === 0 ? 'today' : 'missed'
}

export function countdownText(days: number): string {
  if (days > 1) return `${days.toLocaleString('en-IN')} days left`
  if (days === 1) return '1 day left'
  if (days === 0) return 'Last day today'
  return 'Date missed'
}

/** Official countdowns for projects that are not fully open, soonest first, missed last. */
export function countdowns(projects: Project[], now: Date = new Date(), dates: OpeningDate[] = OPENING_DATES): Countdown[] {
  const byId = new Map(projects.map((p) => [p.id, p]))
  const list: Countdown[] = []
  for (const d of dates) {
    const project = byId.get(d.projectId)
    if (!project || project.status === 'Operational') continue
    const sourceRef = sourceById(recordFor(project), d.source)
    if (!sourceRef?.official) continue
    const days = daysUntilInIst(d.deadline, now)
    list.push({ ...d, project, sourceRef, days, state: countdownState(days) })
  }
  const rank = (c: Countdown) => (c.state === 'missed' ? 1 : 0)
  return list.sort((a, b) => rank(a) - rank(b) || a.days - b.days || a.project.name.localeCompare(b.project.name))
}

function sourceCite(s: SourceRef): string {
  return `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.publisher)}, ${esc(formatDate(s.published))}</a> <span class="tag">Official</span>`
}

/** One countdown block. data-deadline lets the shared script keep the number current. */
export function countdownBlock(c: Countdown, withName = false): string {
  return `<div class="cd cd-${c.state}" data-deadline="${c.deadline}">
    ${withName ? `<h3><a href="${directoryPath(c.project)}">${esc(c.project.name)}</a></h3><p class="badges">${statusBadge(c.project.status)}</p>` : ''}
    <p class="cd-num"><b data-cd-text>${esc(countdownText(c.days))}</b></p>
    <p class="cd-what">${esc(c.what)}: official date <b>${esc(deadlineLabel(c))}</b></p>
    <p class="cd-src">“${esc(c.stated)}” ${sourceCite(c.sourceRef)}</p>
    <p class="cd-missed muted"${c.state === 'missed' ? '' : ' hidden'}>The official date has passed and the project is not recorded as fully open. If a new official date is announced, it will replace this one.</p>
  </div>`
}

/** The section for a project page, or '' when the project has no official date. */
export function projectCountdownSection(project: Project, now: Date = new Date()): string {
  const list = countdowns([project], now)
  if (!list.length) return ''
  return `<section class="cd-wrap" aria-labelledby="cd-h"><p class="stamp">Kal · countdown to opening</p><h2 id="cd-h">Countdown to opening</h2>${list
    .map((c) => countdownBlock(c))
    .join('')}<p class="muted">Counted by the calendar in India. A countdown is shown only for a date stated by an official source. <a href="${countdownPath}">All countdowns</a></p></section>`
}

export function countdownPage(projects: Project[], now: Date = new Date()): string {
  const list = countdowns(projects, now)
  const withDate = new Set(list.map((c) => c.project.id))
  const noDate = projects.filter((p) => p.status !== 'Operational' && !withDate.has(p.id))
  const body = `
    <section class="intro">
      <p class="stamp">Kal · countdown to opening</p>
      <h1>Countdown to opening</h1>
      <p>Days left to each official opening date. When a date passes and the project is still not fully open, the countdown changes to <b>Date missed</b>. Only dates stated by an official source (a government release, ministry or implementing agency) are counted; dates that appear only in news reports are not.</p>
    </section>
    <section aria-labelledby="cd-list-h"><h2 id="cd-list-h">${list.length} official date${list.length === 1 ? '' : 's'}</h2>
      <div class="cd-grid">${list.map((c) => countdownBlock(c, true)).join('')}</div>
    </section>
    <section aria-labelledby="cd-none-h"><h2 id="cd-none-h">No official date yet (${noDate.length})</h2>
      <p>These projects are not fully open, but no official source in their record gives an opening date. Any dates on their pages come from news reports and are labelled there.</p>
      <ul class="plain">${noDate.map((p) => `<li><a href="${directoryPath(p)}">${esc(p.name)}</a></li>`).join('')}</ul>
    </section>
    <p class="muted">Know of an official opening date we are missing? <a href="/data">How the data is checked</a> explains how to send it with its source.</p>`
  return layout({
    meta: {
      path: countdownPath,
      title: 'Countdown to opening: official dates for India’s infrastructure | Bharat Build',
      description: 'Days left to official opening dates of Indian metro, rail, road and airport projects, switching to “Date missed” when a date passes. Official sources only.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build countdown to opening',
    },
    active: countdownPath,
    body,
  })
}

export const COUNTDOWN_CSS = `
.cd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.cd{border:1px solid var(--line);border-radius:14px;padding:14px 16px;background:var(--panel);position:relative;overflow:hidden}
.cd::before{content:"";position:absolute;inset:0 0 auto 0;height:4px;background:linear-gradient(90deg,#f0b429,#3ee0ff 60%,#3dffa8)}
.cd h3{margin:4px 0}
.cd-num{margin:6px 0}.cd-num b{font-size:30px;line-height:1.1;font-variant-numeric:tabular-nums}
.cd-missed .cd-num b,.cd.cd-missed .cd-num b{color:var(--warn)}
.cd.cd-missed::before{background:var(--warn)}
.cd p{margin:6px 0}.cd-src{font-size:14px}
`

/** Keeps every countdown current in the browser, by the date in India. */
export const COUNTDOWN_JS = `(function(){
var els=document.querySelectorAll('[data-deadline]');if(!els.length)return;
var ist=new Date(Date.now()+19800000),today=Date.UTC(ist.getUTCFullYear(),ist.getUTCMonth(),ist.getUTCDate());
Array.prototype.forEach.call(els,function(el){
  var p=el.getAttribute('data-deadline').split('-').map(Number),d=Math.round((Date.UTC(p[0],p[1]-1,p[2])-today)/86400000);
  var t=el.querySelector('[data-cd-text]');if(t)t.textContent=d>1?d.toLocaleString('en-IN')+' days left':d===1?'1 day left':d===0?'Last day today':'Date missed';
  el.className=el.className.replace(/cd-(counting|today|missed)/,'cd-'+(d>0?'counting':d===0?'today':'missed'));
  var m=el.querySelector('.cd-missed');if(m)m.hidden=d>=0;
});
})();
`
