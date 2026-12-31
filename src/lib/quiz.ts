/**
 * Weekly quiz: five questions on India's infrastructure, made at build time from the site's own
 * records. Only facts whose source is official (a government release, ministry or implementing
 * agency) are used, and every wrong option is a real value from the same data, so nothing is
 * invented. The five are picked by the ISO week in India (IST), so everyone sees the same set
 * that week; the browser repeats the same pick (QUIZ_PICK_JS) so an older build still shows the
 * current week. Without JavaScript the build week's questions show with answers in <details>.
 */
import { METRO_LENGTH, METRO_LENGTH_SOURCE, type MetroLengthRow } from '../data/metroLength'
import { CATEGORY_META, type Category, type Project, type SourceRef } from '../data/types'
import { formatCrore, formatDate, recordFor, sourceById } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout } from './staticPages'

export const quizPath = '/quiz'
export const QUIZ_SIZE = 5

export type QuizKind = 'metro-length' | 'milestone-year' | 'state' | 'category' | 'cost'

export interface QuizQuestion {
  id: string
  kind: QuizKind
  /** What the question is about (project or city id); one subject per week where possible. */
  subject: string
  question: string
  options: string[]
  /** Index of the correct option. */
  answer: number
  explanation: string
  source: Pick<SourceRef, 'url' | 'publisher' | 'published' | 'official'>
  /** The site's own page for this fact. */
  page: { href: string; text: string }
}

// ------------------------------------------------------------------ deterministic helpers

/** FNV-1a, 32-bit. Same as quizHash in QUIZ_PICK_JS. */
export function quizHash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

/** mulberry32. Same as quizRand in QUIZ_PICK_JS. */
function quizRand(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A shuffled list of 0..n-1. Same as quizShuffle in QUIZ_PICK_JS. */
export function quizShuffle(n: number, seed: number): number[] {
  const r = quizRand(seed)
  const a = Array.from({ length: n }, (_, i) => i)
  for (let j = n - 1; j > 0; j--) {
    const k = Math.floor(r() * (j + 1))
    ;[a[j], a[k]] = [a[k], a[j]]
  }
  return a
}

/** ISO week by the calendar in India, as "2027-W01". Same as quizWeek in QUIZ_PICK_JS. */
export function quizWeek(now: Date = new Date()): string {
  const d = new Date(now.getTime() + 19800000)
  const day = (d.getUTCDay() + 6) % 7
  const thursday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (3 - day) * 86400000
  const year = new Date(thursday).getUTCFullYear()
  const week = Math.floor((thursday - Date.UTC(year, 0, 1)) / 604800000) + 1
  return `${year}-W${week < 10 ? '0' : ''}${week}`
}

/**
 * The week's questions, as indexes into the pool. Takes the seeded order and prefers a mix: first
 * one question per kind and subject, then any new subject, then anything left.
 * Same as quizPick in QUIZ_PICK_JS.
 */
export function quizPick(pool: Array<{ id: string; k: string; s: string }>, week: string, n = QUIZ_SIZE): number[] {
  const order = quizShuffle(pool.length, quizHash(`bharat-build-quiz ${week}`))
  const out: number[] = []
  const kinds = new Set<string>()
  const subjects = new Set<string>()
  const taken = new Set<string>()
  for (let pass = 0; pass < 3 && out.length < n; pass++) {
    for (let i = 0; i < order.length && out.length < n; i++) {
      const q = pool[order[i]]
      if (taken.has(q.id)) continue
      if (pass < 2 && subjects.has(q.s)) continue
      if (pass < 1 && kinds.has(q.k)) continue
      taken.add(q.id)
      kinds.add(q.k)
      subjects.add(q.s)
      out.push(order[i])
    }
  }
  return out
}

function shuffled<T>(items: T[], key: string): T[] {
  return quizShuffle(items.length, quizHash(key)).map((i) => items[i])
}

function withAnswer(id: string, correct: string, wrong: string[], sortOptions = false): Pick<QuizQuestion, 'options' | 'answer'> {
  const all = [correct, ...wrong]
  const options = sortOptions ? [...all].sort() : shuffled(all, `options ${id}`)
  return { options, answer: options.indexOf(correct) }
}

// ------------------------------------------------------------------ question templates

const metroSource = {
  url: METRO_LENGTH_SOURCE.url,
  publisher: METRO_LENGTH_SOURCE.publisher,
  published: METRO_LENGTH_SOURCE.published,
  official: true,
}

function metroName(row: MetroLengthRow): string {
  return row.name.split(' (')[0]
}

function kmText(km: number): string {
  return `${km.toLocaleString('en-IN', { maximumFractionDigits: 3 })} km`
}

/** "Which of these has the longest (or shortest) metro running today?" from the PIB annexure. */
function metroQuestions(rows: MetroLengthRow[] = METRO_LENGTH, count = 8): QuizQuestion[] {
  const metros = rows.filter((r) => r.kind === 'metro').sort((a, b) => b.km - a.km)
  const n = metros.length
  const out: QuizQuestion[] = []
  for (let i = 0; i < n && out.length < count; i++) {
    const group = [0, 3, 7, 11].map((step) => metros[(i + step) % n])
    if (new Set(group.map((r) => r.km)).size !== group.length || new Set(group.map((r) => r.id)).size !== group.length) continue
    const longest = out.length % 2 === 0
    const pick = [...group].sort((a, b) => (longest ? b.km - a.km : a.km - b.km))[0]
    const id = `metro-${longest ? 'longest' : 'shortest'}-${group.map((r) => r.id).join('-')}`
    out.push({
      id,
      kind: 'metro-length',
      subject: pick.id,
      question: `Which of these cities had the ${longest ? 'longest' : 'shortest'} operational metro on ${formatDate(METRO_LENGTH_SOURCE.published)}, by the Housing Ministry’s count?`,
      ...withAnswer(id, metroName(pick), group.filter((r) => r.id !== pick.id).map(metroName)),
      explanation: `Operational metro length given to the Rajya Sabha on ${formatDate(METRO_LENGTH_SOURCE.published)}: ${[...group]
        .sort((a, b) => b.km - a.km)
        .map((r) => `${metroName(r)} ${kmText(r.km)}`)
        .join(', ')}.`,
      source: metroSource,
      page: pick.transitCity ? { href: `/transit/${pick.transitCity}`, text: `What runs in ${metroName(pick)} today` } : { href: '/leaderboard', text: 'State leaderboard' },
    })
  }
  return out
}

interface OfficialEvent {
  project: Project
  index: number
  date: string
  label: string
  source: SourceRef
}

/**
 * Official and primary: flagged official, and not a news outlet. News On AIR is the public
 * broadcaster's news service, so its reports stay out even though the data marks them official.
 */
const NEWS_HOSTS = ['newsonair.gov.in', 'www.newsonair.gov.in']
export function isPrimaryOfficial<T extends { url: string; official: boolean }>(s: T | undefined): s is T {
  if (!s?.official) return false
  try {
    return !NEWS_HOSTS.includes(new URL(s.url).hostname)
  } catch {
    return false
  }
}

/** Actual milestones (things that happened) from official sources. */
function officialEvents(projects: Project[]): OfficialEvent[] {
  return projects.flatMap((project) => {
    const record = recordFor(project)
    return record.milestones.flatMap((m, index) => {
      const source = sourceById(record, m.source)
      return m.kind === 'actual' && isPrimaryOfficial(source) ? [{ project, index, date: m.date, label: m.label, source }] : []
    })
  })
}

/** "In which year did this happen?" Labels that already name a year are left out. */
function yearQuestions(projects: Project[]): QuizQuestion[] {
  const events = officialEvents(projects).filter((e) => !/\b(19|20)\d\d\b/.test(e.label))
  const years = [...new Set(events.map((e) => e.date.slice(0, 4)))].sort()
  if (years.length < 4) return []
  return events.map((e) => {
    const year = e.date.slice(0, 4)
    const wrong = years
      .filter((y) => y !== year)
      .sort((a, b) => Math.abs(Number(a) - Number(year)) - Math.abs(Number(b) - Number(year)) || a.localeCompare(b))
      .slice(0, 3)
    const id = `year-${e.project.id}-${e.index}`
    return {
      id,
      kind: 'milestone-year' as const,
      subject: e.project.id,
      question: `In which year did this happen? ${e.project.name}: ${e.label}.`,
      ...withAnswer(id, year, wrong, true),
      explanation: `It happened on ${formatDate(e.date)}, as recorded by ${e.source.publisher}.`,
      source: e.source,
      page: { href: directoryPath(e.project), text: e.project.name },
    }
  })
}

/** The best official source for a project: one behind an official milestone or cost, else the first. */
function officialSource(project: Project): SourceRef | undefined {
  const record = recordFor(project)
  const used = [...record.milestones.map((m) => m.source), ...record.costs.map((c) => c.source)]
  const official = record.sources.filter((s) => isPrimaryOfficial(s))
  return official.find((s) => used.includes(s.id)) ?? official[0]
}

/** "Which state is X in?" for projects in one state, with an official source in their record. */
function stateQuestions(projects: Project[]): QuizQuestion[] {
  const eligible = projects.filter((p) => p.states.length === 1 && officialSource(p))
  const states = [...new Set(eligible.map((p) => p.states[0]))].sort()
  if (states.length < 4) return []
  return eligible.map((p) => {
    const state = p.states[0]
    const id = `state-${p.id}`
    const wrong = shuffled(
      states.filter((s) => s !== state),
      `wrong ${id}`,
    ).slice(0, 3)
    return {
      id,
      kind: 'state' as const,
      subject: p.id,
      question: `Which state or union territory is ${p.name} in?`,
      ...withAnswer(id, state, wrong),
      explanation: `${p.name} is in ${state}. Its implementing agency: ${recordFor(p).authority}.`,
      source: officialSource(p)!,
      page: { href: directoryPath(p), text: p.name },
    }
  })
}

const CATEGORY_QUESTION: Partial<Record<Category, string>> = {
  airport: 'Which of these is an airport project?',
  bridge: 'Which of these is a bridge project?',
  port: 'Which of these is a port project?',
}
/** Names that give the answer away are not used as wrong options. */
const GIVEAWAY = /\b(bridge|setu|airport|port)\b/i

/** "Which of these is an airport project?" Every option is a tracked project with an official source. */
function categoryQuestions(projects: Project[]): QuizQuestion[] {
  const eligible = projects.filter((p) => officialSource(p))
  const out: QuizQuestion[] = []
  for (const [category, question] of Object.entries(CATEGORY_QUESTION) as Array<[Category, string]>) {
    const others = eligible.filter((p) => p.category !== category && !CATEGORY_QUESTION[p.category] && !GIVEAWAY.test(p.name))
    for (const p of eligible.filter((x) => x.category === category)) {
      const id = `category-${p.id}`
      const wrong = shuffled(others, `wrong ${id}`).slice(0, 3)
      if (wrong.length < 3) continue
      out.push({
        id,
        kind: 'category',
        subject: p.id,
        question,
        ...withAnswer(id, p.name, wrong.map((w) => w.name)),
        explanation: `${p.name} is tracked under ${CATEGORY_META[category].label}. The others: ${wrong
          .map((w) => `${w.name} (${CATEGORY_META[w.category].label})`)
          .join(', ')}.`,
        source: officialSource(p)!,
        page: { href: directoryPath(p), text: p.name },
      })
    }
  }
  return out
}

interface OfficialCost {
  project: Project
  crore: number
  source: SourceRef
}

/** Approved whole-project costs from official sources. */
function officialCosts(projects: Project[]): OfficialCost[] {
  return projects.flatMap((project) => {
    const record = recordFor(project)
    const cost = record.costs.find((c) => c.kind === 'approved' && !c.partialScope && isPrimaryOfficial(sourceById(record, c.source)))
    return cost ? [{ project, crore: cost.crore, source: sourceById(record, cost.source)! }] : []
  })
}

/** "Which of these had the highest approved cost?" Every figure is an official approved cost. */
function costQuestions(projects: Project[], count = 6): QuizQuestion[] {
  const costs = officialCosts(projects).sort((a, b) => b.crore - a.crore)
  const n = costs.length
  if (n < 4) return []
  const out: QuizQuestion[] = []
  for (let i = 0; i < n && out.length < count; i++) {
    const group = [0, 2, 5, 8].map((step) => costs[(i + step) % n])
    if (new Set(group.map((c) => c.project.id)).size !== group.length || new Set(group.map((c) => c.crore)).size !== group.length) continue
    const top = [...group].sort((a, b) => b.crore - a.crore)[0]
    const id = `cost-${group.map((c) => c.project.id).join('-')}`
    out.push({
      id,
      kind: 'cost',
      subject: top.project.id,
      question: 'Which of these had the highest approved cost?',
      ...withAnswer(id, top.project.name, group.filter((c) => c !== top).map((c) => c.project.name)),
      explanation: `Approved cost at sanction, in official records: ${[...group]
        .sort((a, b) => b.crore - a.crore)
        .map((c) => `${c.project.name} ${formatCrore(c.crore)}`)
        .join(', ')}.`,
      source: top.source,
      page: { href: directoryPath(top.project), text: top.project.name },
    })
  }
  return out
}

/** Every question the quiz can ask, in a stable order. */
export function quizPool(projects: Project[]): QuizQuestion[] {
  return [...metroQuestions(), ...yearQuestions(projects), ...stateQuestions(projects), ...categoryQuestions(projects), ...costQuestions(projects)].filter(
    (q) => q.source.official,
  )
}

export interface QuizJson {
  id: string
  k: QuizKind
  s: string
  q: string
  o: string[]
  a: number
  e: string
  /** Source citation text and URL. */
  c: string
  u: string
  /** The site's own page. */
  h: string
  t: string
}

function citation(q: QuizQuestion): string {
  return `${q.source.publisher}, ${formatDate(q.source.published)}`
}

export function quizJson(pool: QuizQuestion[]): QuizJson[] {
  return pool.map((q) => ({
    id: q.id,
    k: q.kind,
    s: q.subject,
    q: q.question,
    o: q.options,
    a: q.answer,
    e: q.explanation,
    c: citation(q),
    u: q.source.url,
    h: q.page.href,
    t: q.page.text,
  }))
}

/** The five questions for the week that `now` falls in, by the calendar in India. */
export function weeklyQuestions(pool: QuizQuestion[], now: Date = new Date()): QuizQuestion[] {
  return quizPick(quizJson(pool), quizWeek(now)).map((i) => pool[i])
}

export function weekLabel(week: string): string {
  const [year, w] = week.split('-W')
  return `Week ${Number(w)} of ${year}`
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

function staticQuestion(q: QuizQuestion, n: number): string {
  return `<li><fieldset class="qz">
      <legend><span class="qz-n">Question ${n}</span> ${esc(q.question)}</legend>
      <ul class="qz-opts plain">${q.options.map((o, i) => `<li><b>${LETTERS[i]}.</b> ${esc(o)}</li>`).join('')}</ul>
      <details><summary>Show the answer</summary>
        <p><b>Answer: ${LETTERS[q.answer]}. ${esc(q.options[q.answer])}</b></p>
        <p>${esc(q.explanation)}</p>
        <p class="qz-links">Source: <a href="${esc(q.source.url)}" rel="noopener" target="_blank">${esc(citation(q))}</a> <span class="tag">Official</span> · On Bharat Build: <a href="${esc(q.page.href)}">${esc(q.page.text)}</a></p>
      </details>
    </fieldset></li>`
}

export function quizPage(projects: Project[], now: Date = new Date()): string {
  const pool = quizPool(projects)
  const week = quizWeek(now)
  const questions = weeklyQuestions(pool, now)
  const json = JSON.stringify(quizJson(pool)).replace(/</g, '\\u003c')
  const body = `
    <section class="intro">
      <p class="stamp">Aaj aur kal, ek jagah · weekly quiz</p>
      <h1>Weekly quiz</h1>
      <p>Five questions on India’s metros, expressways, airports, bridges and rail. A new set comes every Monday, by the calendar in India, and everyone sees the same five that week. Every question is made from a fact in an official source (a government release, ministry or implementing agency), and every wrong option is a real figure, year or name from the same records.</p>
      <p class="qz-week"><b data-quiz-week>${esc(weekLabel(week))}</b> <span class="muted">(${QUIZ_SIZE} questions from a pool of ${pool.length})</span></p>
    </section>
    <section aria-labelledby="qz-h">
      <h2 id="qz-h" class="sr-only">This week’s questions</h2>
      <div id="quiz" data-week="${esc(week)}">
        <ol class="qz-list plain">${questions.map((q, i) => staticQuestion(q, i + 1)).join('')}</ol>
        <p class="muted">Pick an answer in your head, then open “Show the answer”. With JavaScript on, you can tap an answer and get your score.</p>
      </div>
      <div id="qz-score" class="qz-score" aria-live="polite" hidden></div>
    </section>
    <section class="today-link"><p class="stamp">Aaj aur kal, ek jagah</p><p>What runs today is on <a href="/transit">Transit</a>; what is being built is on <a href="/projects">Projects</a>. How each fact is checked: <a href="/data">Data &amp; sources</a>.</p></section>
    <script type="application/json" id="quiz-pool">${json}</script>`
  return layout({
    meta: {
      path: quizPath,
      title: 'Weekly quiz: India’s infrastructure in five questions | Bharat Build',
      description: 'Five questions a week on India’s metros, expressways, airports and rail, each from an official source, with the answer, a short explanation and the source.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build weekly quiz',
    },
    active: quizPath,
    body,
  })
}

export const QUIZ_CSS = `
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.qz-list{display:grid;gap:14px;padding:0;list-style:none}
.qz{border:1px solid var(--line);border-radius:14px;padding:14px 16px;background:var(--panel);margin:0;position:relative;overflow:hidden}
.qz::before{content:"";position:absolute;inset:0 0 auto 0;height:4px;background:linear-gradient(90deg,#f0b429,#3ee0ff 60%,#3dffa8)}
.qz legend{font-weight:600;font-size:17px;padding:0;margin-top:6px;float:left;width:100%}
.qz legend+*{clear:both}
.qz-n{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--warn);font-weight:600}
.qz-opts li{margin:6px 0}
.qz-btns{display:grid;gap:8px;margin:12px 0 0}
.qz-btns button{text-align:left;cursor:pointer;width:100%}
.qz-btns button:disabled{cursor:default;opacity:1}
.qz-btns button.qz-right{border:2px solid var(--ok)}
.qz-btns button.qz-wrong{border:2px dashed var(--warn)}
.qz-mark{font-weight:700;margin-left:6px}
.qz-feedback:not(:empty){margin-top:10px;border-left:4px solid var(--accent);padding:4px 12px}
.qz-feedback p{margin:6px 0}
.qz-links{font-size:14px}
.qz-score{margin-top:18px;border:1px solid var(--accent);border-radius:14px;padding:14px 16px;background:var(--panel)}
.qz-score b.big{font-size:30px;font-variant-numeric:tabular-nums}
.qz-score input{width:100%;margin-top:8px}
`

/** Pure helpers, the same as quizHash, quizShuffle, quizWeek and quizPick above. ES5. */
export const QUIZ_PICK_JS = `function quizHash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0}
function quizRand(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function quizShuffle(n,seed){var r=quizRand(seed),a=[],i,j,k,t;for(i=0;i<n;i++)a.push(i);for(j=n-1;j>0;j--){k=Math.floor(r()*(j+1));t=a[j];a[j]=a[k];a[k]=t}return a}
function quizWeek(ms){var d=new Date(ms+19800000),day=(d.getUTCDay()+6)%7,th=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())+(3-day)*86400000,y=new Date(th).getUTCFullYear(),w=Math.floor((th-Date.UTC(y,0,1))/604800000)+1;return y+'-W'+(w<10?'0':'')+w}
function quizPick(pool,week,n){var order=quizShuffle(pool.length,quizHash('bharat-build-quiz '+week)),out=[],kinds={},subj={},taken={},pass,i,q;
for(pass=0;pass<3&&out.length<n;pass++){for(i=0;i<order.length&&out.length<n;i++){q=pool[order[i]];if(taken[q.id])continue;if(pass<2&&subj[q.s])continue;if(pass<1&&kinds[q.k])continue;taken[q.id]=1;kinds[q.k]=1;subj[q.s]=1;out.push(order[i])}}return out}
`

/** Turns the quiz into tap-to-answer questions for the visitor's current week in India. */
export const QUIZ_JS = `(function(){
var poolEl=document.getElementById('quiz-pool'),box=document.getElementById('quiz'),scoreBox=document.getElementById('qz-score');
if(!poolEl||!box||!scoreBox)return;
${QUIZ_PICK_JS}
var pool;try{pool=JSON.parse(poolEl.textContent)}catch(e){return}
var week=quizWeek(Date.now()),picked=quizPick(pool,week,${QUIZ_SIZE}),L=['A','B','C','D','E','F'],answered=0,score=0;
var wk=document.querySelector('[data-quiz-week]');if(wk){var p=week.split('-W');wk.textContent='Week '+Number(p[1])+' of '+p[0]}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function link(href,text,ext){var a=el('a',null,text);a.href=href;if(ext){a.rel='noopener';a.target='_blank'}return a}
var list=el('ol','qz-list plain');
picked.forEach(function(idx,n){
  var q=pool[idx],li=el('li'),fs=el('fieldset','qz'),lg=el('legend'),fb=el('div','qz-feedback'),btns=el('div','qz-btns');
  lg.appendChild(el('span','qz-n','Question '+(n+1)));lg.appendChild(document.createTextNode(' '+q.q));fs.appendChild(lg);
  fb.setAttribute('aria-live','polite');
  q.o.forEach(function(opt,i){
    var b=el('button',null,L[i]+'. '+opt);b.type='button';
    b.addEventListener('click',function(){
      if(fs.getAttribute('data-done'))return;fs.setAttribute('data-done','1');answered++;
      var right=i===q.a;if(right)score++;
      Array.prototype.forEach.call(btns.querySelectorAll('button'),function(x,j){x.disabled=true;
        if(j===q.a){x.className='qz-right';x.appendChild(el('span','qz-mark',' \\u2713 correct answer'))}
        else if(j===i){x.className='qz-wrong';x.appendChild(el('span','qz-mark',' \\u2717 your answer'))}});
      var head=el('p');head.appendChild(el('b',null,right?'Correct!':'Not quite. The answer is '+L[q.a]+'. '+q.o[q.a]+'.'));fb.appendChild(head);
      fb.appendChild(el('p',null,q.e));
      var src=el('p','qz-links');src.appendChild(document.createTextNode('Source: '));src.appendChild(link(q.u,q.c,true));src.appendChild(document.createTextNode(' '));src.appendChild(el('span','tag','Official'));
      src.appendChild(document.createTextNode(' \\u00b7 On Bharat Build: '));src.appendChild(link(q.h,q.t,false));fb.appendChild(src);
      if(answered===picked.length)showScore();
    });
    btns.appendChild(b);
  });
  fs.appendChild(btns);fs.appendChild(fb);li.appendChild(fs);list.appendChild(li);
});
box.textContent='';box.setAttribute('data-week',week);box.appendChild(list);
function showScore(){
  var url='${SITE_URL}${quizPath}',text='I scored '+score+'/'+picked.length+' on the Bharat Build weekly quiz. '+url;
  scoreBox.textContent='';
  var p=el('p');p.appendChild(document.createTextNode('Your score: '));p.appendChild(el('b','big',score+' out of '+picked.length));scoreBox.appendChild(p);
  scoreBox.appendChild(el('p','muted','A new set of five comes next Monday.'));
  var share=el('button','btn','Share your score');share.type='button';var status=el('p','muted');status.setAttribute('role','status');
  share.addEventListener('click',function(){
    if(navigator.share){navigator.share({text:text}).catch(function(){});return}
    function manual(){var inp=el('input');inp.readOnly=true;inp.value=text;inp.setAttribute('aria-label','Your score to copy');status.textContent='Copy this text:';status.appendChild(inp);inp.select()}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){status.textContent='Copied: '+text},manual)}else manual();
  });
  scoreBox.appendChild(share);scoreBox.appendChild(status);scoreBox.hidden=false;
}
})();
`
