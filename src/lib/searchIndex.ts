/**
 * Search everything: one box for projects, airports, cities, states, transit lines and stations,
 * Vande Bharat services and the site's own sections. The index is written at build time to
 * /search-index.json from the site's own data only, and every entry links to a page the build
 * writes. Matching runs in the browser (SEARCH_JS); the same rankSearch() is used by the tests.
 */
import { CITIES } from '../data/cities'
import type { City, Project } from '../data/types'
import { CATEGORY_META } from '../data/types'
import { allServices, type Service } from '../data/vandeBharat'
import { projectsNearCity } from './filters'
import { SITE_URL, typeLabel } from './share'
import { NAV, directoryPath, esc, layout, statePath } from './staticPages'
import type { SearchEntry as TransitEntry } from './transitPages'
import { vandeBharatPath } from './vandeBharatPage'

export const searchPath = '/search'
export const searchIndexPath = '/search-index.json'

/** p project, a airport, c city, s state, t transit, v train service, g site section. */
export type SearchKind = 'p' | 'a' | 'c' | 's' | 't' | 'v' | 'g'

/** Short keys keep the file small: n name, k kind, d detail, u link, a other names. */
export interface SearchItem {
  n: string
  k: SearchKind
  d: string
  u: string
  a?: string
}

export const KIND_LABEL: Record<SearchKind, string> = {
  c: 'City',
  s: 'State',
  p: 'Project',
  a: 'Airport',
  t: 'Transit',
  v: 'Train',
  g: 'Page',
}

/** Order on the page and among equally good matches. */
const KIND_PLURAL: Record<SearchKind, string> = { c: 'Cities', s: 'States', p: 'Projects', a: 'Airports', t: 'Metro lines, stations and systems', v: 'Trains', g: 'Pages' }

export const KIND_ORDER: SearchKind[] = ['c', 's', 'p', 'a', 't', 'v', 'g']

export function cityPath(city: Pick<City, 'id'>): string {
  return `/city/${city.id}`
}

function plural(n: number, one: string): string {
  return `${n} ${one}${n === 1 ? '' : 's'}`
}

function others(name: string, values: string[]): string | undefined {
  const seen = new Set<string>()
  const lower = name.toLowerCase()
  for (const v of values) {
    const x = v.trim().toLowerCase()
    if (x && x !== lower) seen.add(x)
  }
  return seen.size ? [...seen].join(' | ') : undefined
}

function item(n: string, k: SearchKind, d: string, u: string, alt: string[] = []): SearchItem {
  const a = others(n, alt)
  return a ? { n, k, d, u, a } : { n, k, d, u }
}

export interface SearchSources {
  projects: Project[]
  cities?: City[]
  transit?: TransitEntry[]
  services?: Service[]
}

export function buildSearchIndex({ projects, cities = CITIES, transit = [], services = allServices() }: SearchSources): SearchItem[] {
  const out: SearchItem[] = []

  for (const city of cities) {
    const near = projectsNearCity(projects, city.id).length
    out.push(item(city.name, 'c', `City map · ${plural(near, 'project')}`, cityPath(city), city.aliases))
  }

  const states = [...new Set(projects.flatMap((p) => p.states))].sort((a, b) => a.localeCompare(b))
  for (const state of states) {
    const count = projects.filter((p) => p.states.includes(state)).length
    out.push(item(state, 's', `State · ${plural(count, 'project')}`, statePath(state)))
  }

  for (const p of projects) {
    const kind: SearchKind = p.category === 'airport' ? 'a' : 'p'
    const detail = [p.category === 'airport' ? 'Airport' : typeLabel(p), p.status, p.states.join(', ')].join(' · ')
    out.push(item(p.name, kind, detail, directoryPath(p), [p.shortName, CATEGORY_META[p.category].label, ...p.keyCities, ...p.stops]))
  }

  for (const e of transit) out.push(item(e.n, 't', `${e.t} · ${e.c}`, e.u))

  for (const s of services) {
    const kind = s.kind === 'sleeper' ? 'Vande Bharat sleeper' : 'Vande Bharat chair car'
    out.push(item(s.name, 'v', s.numbers ? `${kind} · ${s.numbers}` : kind, vandeBharatPath, s.numbers ? s.numbers.split('/') : []))
  }

  for (const [href, label] of NAV) if (href !== searchPath) out.push(item(label, 'g', 'Bharat Build page', href))
  return out
}

export function countByKind(index: SearchItem[]): Record<SearchKind, number> {
  const counts = { c: 0, s: 0, p: 0, a: 0, t: 0, v: 0, g: 0 }
  for (const e of index) counts[e.k] += 1
  return counts
}

/**
 * Case-insensitive matching that also works for Devanagari and Malayalam names. Every word of the
 * query must appear; exact names come first, then names that start with the query, then the rest.
 * Kept free of imports and types-only syntax so SEARCH_JS can embed it as written.
 */
export function rankSearch(index: SearchItem[], query: string, kind?: string): SearchItem[] {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\s·–—\-,()|/]+/g, ' ')
      .trim()
  const q = norm(query)
  if (!q) return []
  const words = q.split(' ')
  const order = 'cspatvg'
  const hits: Array<[number, number, number, SearchItem]> = []
  for (let i = 0; i < index.length; i++) {
    const e = index[i]
    if (kind && e.k !== kind) continue
    const name = norm(e.n)
    const alts = e.a ? e.a.split(' | ').map(norm) : []
    const hay = name + ' ' + alts.join(' ') + ' ' + norm(e.d)
    if (!words.every((w) => hay.indexOf(w) >= 0)) continue
    const names = [name, ...alts]
    let score = 4
    if (names.some((x) => x === q)) score = 0
    else if (names.some((x) => x.indexOf(q) === 0)) score = 1
    else if (names.some((x) => (' ' + x).indexOf(' ' + q) >= 0)) score = 2
    else if (names.some((x) => x.indexOf(q) >= 0)) score = 3
    hits.push([score, order.indexOf(e.k), i, e])
  }
  hits.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
  return hits.map((h) => h[3])
}

export function searchPage(index: SearchItem[]): string {
  const counts = countByKind(index)
  const covered = KIND_ORDER.filter((k) => counts[k] > 0)
    .map((k) => `<li><b>${counts[k].toLocaleString('en-IN')}</b> ${esc(counts[k] === 1 ? KIND_LABEL[k].toLowerCase() : KIND_PLURAL[k].toLowerCase())}</li>`)
    .join('')
  const options = KIND_ORDER.filter((k) => counts[k] > 0)
    .map((k) => `<option value="${k}">${esc(KIND_PLURAL[k])}</option>`)
    .join('')
  const body = `
    <section class="intro">
      <p class="stamp">Aaj aur kal, ek jagah</p>
      <h1>Search everything</h1>
      <p>One box for what runs today and what is being built: projects, airports, cities, states, metro lines and stations, Vande Bharat services and the pages of this site. It searches only the data already on Bharat Build, and every result opens this site’s own page for it.</p>
    </section>
    <form class="filters sx-form" id="bb-search" role="search" action="${searchPath}" method="get">
      <label class="sx-q">Search Bharat Build <input type="search" name="q" id="sx-q" placeholder="Project, city, state, station or train" autocomplete="off" spellcheck="false" aria-describedby="sx-hint" aria-controls="sx-results" /></label>
      <label>Show <select name="k" id="sx-k"><option value="">Everything</option>${options}</select></label>
      <button class="btn" type="submit">Search</button>
      <p class="hint" id="sx-hint">Results appear as you type. Use the arrow keys to move through them and Esc to clear. Hindi and Malayalam station names work where the operator publishes them.</p>
    </form>
    <p id="sx-count" class="sx-count" role="status" aria-live="polite" aria-atomic="true"></p>
    <ol id="sx-results" class="results sx-results"></ol>
    <noscript><p class="warn">Search needs JavaScript. Browse <a href="/projects">all projects</a>, <a href="/states">states</a> or <a href="/transit">transit</a> instead.</p></noscript>
    <section aria-labelledby="sx-what-h" class="sx-what">
      <h2 id="sx-what-h">What the search covers</h2>
      <ul class="sx-counts">${covered}</ul>
      <p class="muted">Pin codes are coming.</p>
      <p class="muted">Airports are the airport projects tracked on this site; transit lines and stations are those published in the operators’ official data on the transit pages.</p>
    </section>`
  return layout({
    meta: {
      path: searchPath,
      title: 'Search everything: projects, cities, states, stations and trains | Bharat Build',
      description: 'One search box for India’s infrastructure projects, airports, cities, states, metro lines and stations, and Vande Bharat services on Bharat Build.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build search',
    },
    active: searchPath,
    body,
  })
}

export const SEARCH_CSS = `
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.head-search{display:flex;gap:6px;align-items:center}
.head-search input{width:150px;min-height:40px;padding:6px 10px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--text);font:inherit;font-size:14px}
.sx-form .sx-q{flex:1 1 280px}
.sx-form input[type=search]{width:100%;min-height:48px;font-size:18px;padding:10px 14px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--text)}
.sx-form select{min-height:48px}
.sx-count{font-weight:600;margin:4px 0 8px;min-height:1.5em}
.sx-results li{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;padding:10px 4px}
.sx-results a{font-weight:600;font-size:17px}
.sx-results a:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.sx-kind{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:1px 8px;color:var(--muted)}
.sx-counts{display:flex;flex-wrap:wrap;gap:8px 18px;list-style:none;padding:0}
@media (max-width:560px){.head-search{flex-basis:100%}.head-search input{width:100%}}
`

/** Runs only on /search: loads the index once and shows ranked results as you type. */
export const SEARCH_JS = `(function(){
var form=document.getElementById('bb-search');if(!form||!document.getElementById('sx-q'))return;
var rank=${rankSearch.toString()};
var box=document.getElementById('sx-q'),sel=document.getElementById('sx-k'),list=document.getElementById('sx-results'),count=document.getElementById('sx-count'),idx=null,LIMIT=40;
var LABEL=${JSON.stringify(KIND_LABEL)};
function render(){
  list.textContent='';var q=box.value.trim();
  if(!q){count.textContent='';return}
  if(!idx){count.textContent='Loading the search index\\u2026';return}
  var hits=rank(idx,q,sel.value);
  count.textContent=hits.length?(hits.length+' result'+(hits.length===1?'':'s')+(hits.length>LIMIT?', showing the first '+LIMIT:'')):'Nothing found in the data on this site.';
  hits.slice(0,LIMIT).forEach(function(e){var li=document.createElement('li'),a=document.createElement('a'),k=document.createElement('span'),d=document.createElement('small');
    a.href=e.u;a.textContent=e.n;k.className='sx-kind';k.textContent=LABEL[e.k]||'';d.textContent=e.d;li.appendChild(a);li.appendChild(k);li.appendChild(d);list.appendChild(li)});
}
function sync(){var p=new URLSearchParams();if(box.value.trim())p.set('q',box.value.trim());if(sel.value)p.set('k',sel.value);var s=p.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:''))}
var t=null;
box.addEventListener('input',function(){render();clearTimeout(t);t=setTimeout(sync,400)});
sel.addEventListener('change',function(){render();sync()});
form.addEventListener('submit',function(e){e.preventDefault();render();sync();var a=list.querySelector('a');if(a)a.focus()});
function links(){return Array.prototype.slice.call(list.querySelectorAll('a'))}
box.addEventListener('keydown',function(e){if(e.key==='ArrowDown'){var a=links()[0];if(a){e.preventDefault();a.focus()}}else if(e.key==='Escape'){box.value='';render();sync()}});
list.addEventListener('keydown',function(e){var all=links(),i=all.indexOf(document.activeElement);if(i<0)return;
  if(e.key==='ArrowDown'&&i<all.length-1){e.preventDefault();all[i+1].focus()}
  else if(e.key==='ArrowUp'){e.preventDefault();if(i>0)all[i-1].focus();else box.focus()}
  else if(e.key==='Escape'){box.focus()}});
var p0=new URLSearchParams(location.search);if(p0.get('q'))box.value=p0.get('q');if(p0.get('k')&&sel.querySelector('option[value="'+p0.get('k').replace(/[^a-z]/g,'')+'"]'))sel.value=p0.get('k');
render();
fetch('${searchIndexPath}').then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(d){idx=d;render()}).catch(function(){count.textContent='Search could not load. Browse the projects, states or transit pages instead.'});
})();
`
