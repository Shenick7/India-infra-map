/**
 * Embed cards: small standalone pages that news sites and bloggers can put on their own pages
 * with an <iframe>, each linking back to the full page on Bharat Build.
 *
 * Rules:
 * - Only figures the site already shows, with the same honest labels: targets are not
 *   guarantees, and a missing figure says so instead of showing zero.
 * - Static HTML with its own tiny inline style: no scripts, no fonts, no images, no cookies, no
 *   tracking and no requests to any other site. A Content-Security-Policy meta tag enforces it.
 * - Cards are not indexed (noindex) and point search engines to the full page (canonical).
 */
import { METRO_LENGTH, METRO_LENGTH_SOURCE } from '../data/metroLength'
import { METRO_CHECKED } from '../data/metroSystems'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, type Project, type Status } from '../data/types'
import { DATA_AS_OF, NOT_VERIFIED, formatCrore, formatDate } from './insights'
import { CREDIT, SITE_URL } from './share'
import { directoryPath, esc, layout, sideTabs } from './staticPages'
import { MOTTO, MOTTO_EN, futureForCity, transitCities, transitCityPath, type LoadedFeed, type TransitCity } from './transitPages'

export const embedPath = '/embed'
export const embedCityPath = (id: string) => `${embedPath}/city/${id}`
export const embedProjectPath = (id: string) => `${embedPath}/project/${id}`

/** Height the snippet asks for; the card itself is laid out to about 360px. */
export const EMBED_HEIGHT = 380

/** NCR cities the Ministry counts inside its one Delhi and NCR figure. */
const IN_NCR_FIGURE = new Set(['gurugram', 'noida', 'meerut'])

function short(name: string): string {
  return name.replace(/ NCR$/, '')
}

function kmText(km: number): string {
  return `${km.toLocaleString('en-IN', { maximumFractionDigits: 3 })} km`
}

const CARD_CSS = `
:root{--bg:#0f141b;--line:#243041;--text:#e8eef7;--muted:#9fb0c3;--accent:#3ee0ff;color-scheme:dark}
@media (prefers-color-scheme:light){:root{--bg:#fff;--line:#d5dce5;--text:#10161e;--muted:#4b5a6b;--accent:#006c80;color-scheme:light}}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--bg);color:var(--text);font:14px/1.45 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden}
.c{display:flex;flex-direction:column;height:100%;max-height:380px;max-width:600px;padding:14px 16px;border:1px solid var(--line);border-radius:12px;gap:8px}
.top{display:flex;justify-content:space-between;gap:8px;align-items:baseline;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
h1{font-size:18px;line-height:1.25;margin:0}
h2{font-size:12px;margin:0 0 2px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
p{margin:0}
ul{margin:0;padding:0;list-style:none}
li{margin:0 0 4px}
.k li{display:flex;flex-direction:column}
.row{display:flex;flex-wrap:wrap;gap:2px 6px;align-items:center}
.m{color:var(--muted);font-size:12px}
.big{font-size:17px;font-weight:700}
.body{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:8px}
.st{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);border-radius:999px;padding:0 8px;font-size:12px;white-space:nowrap}
.st i{width:10px;height:10px;border-radius:50%;display:inline-block;border:2px solid currentColor}
.st-operational i{background:currentColor}
.st-partially-open i{background:linear-gradient(90deg,currentColor 50%,transparent 50%)}
.st-under-construction i{border-style:dashed}
.st-planned i{border-style:dotted}
.cat{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--muted)}
.cat i{width:9px;height:9px;border-radius:2px;background:var(--c)}
dl{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin:0}
dt{color:var(--muted);font-size:11px}dd{margin:0}
.foot{border-top:1px solid var(--line);padding-top:8px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;align-items:baseline}
.sig{font-size:12px}.sig b{display:block;font-size:12px}
a{color:var(--accent);font-weight:600}
a:focus-visible{outline:3px solid currentColor;outline-offset:2px}
@media (max-width:440px){.c{padding:10px 12px}.k li:nth-child(n+3){display:none}}
@media (max-width:360px){dl{grid-template-columns:1fr}}
`.trim()

function statusPill(status: Status): string {
  return `<span class="st st-${status.replace(/\s+/g, '-').toLowerCase()}"><i aria-hidden="true"></i>${esc(status)}</span>`
}

interface CardOptions {
  /** Full page on Bharat Build that the card links to and names as canonical. */
  fullPath: string
  title: string
  kicker: string
  body: string
  checked: string
}

function cardShell({ fullPath, title, kicker, body, checked }: CardOptions): string {
  const full = `${SITE_URL}${fullPath}`
  return `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'" />
    <meta name="referrer" content="no-referrer" />
    <meta name="robots" content="noindex" />
    <link rel="canonical" href="${esc(full)}" />
    <title>${esc(title)} | Bharat Build</title>
    <style>${CARD_CSS}</style>
  </head>
  <body>
    <article class="c" aria-label="${esc(title)}">
      <p class="top"><span>${esc(kicker)}</span><span>Bharat Build</span></p>
      <h1>${esc(title)}</h1>
      <div class="body">${body}</div>
      <div class="foot">
        <p class="sig"><b>${esc(CREDIT)}</b><span class="m" title="${esc(MOTTO_EN)}">${esc(MOTTO)}. Checked ${esc(formatDate(checked))}.</span></p>
        <p><a href="${esc(full)}" target="_blank" rel="noopener">See sources on Bharat Build ↗</a></p>
      </div>
    </article>
  </body>
</html>
`
}

// ---------------------------------------------------------------- city cards

/** Running km for a city exactly as the Ministry printed it, or why there is none. */
export function cityRunningKm(city: TransitCity): string {
  const rows = METRO_LENGTH.filter((r) => r.transitCity === city.id)
  if (rows.length) {
    return `<p>${rows
      .map(
        (r) =>
          `<span class="big">${esc(kmText(r.km))}</span> <span class="m">${esc(
            r.kind === 'rapid-rail' ? 'Namo Bharat (RRTS)' : r.states.length > 1 ? 'Delhi and NCR, one shared figure' : 'running',
          )}</span>`,
      )
      .join(' · ')}</p><p class="m">Operational length, PIB, ${esc(formatDate(METRO_LENGTH_SOURCE.published))}.</p>`
  }
  if (IN_NCR_FIGURE.has(city.id)) return '<p class="m">Running km: counted in the Ministry’s one Delhi and NCR figure (PIB, 28 Dec 2026).</p>'
  return '<p class="m">Running km: not listed separately by the Ministry.</p>'
}

/** Coming tracked projects, soonest dated target first; undated ones after, by name. */
export function comingForCity(city: TransitCity): Project[] {
  return futureForCity(city)
    .filter((p) => p.status !== 'Operational')
    .sort(
      (a, b) =>
        (a.openingYear ?? Number.POSITIVE_INFINITY) - (b.openingYear ?? Number.POSITIVE_INFINITY) || a.name.localeCompare(b.name),
    )
}

export function cityCard(city: TransitCity): string {
  const name = short(city.name)
  const systems = city.metros.map((m) => m.system)
  const shown = systems.slice(0, 3)
  const aaj = systems.length
    ? `<p>${shown.map(esc).join(' · ')}${systems.length > shown.length ? ` <span class="m">+${systems.length - shown.length} more</span>` : ''}</p>${cityRunningKm(city)}`
    : '<p class="m">No metro or rapid rail listed on Bharat Build for this city yet.</p>'
  const coming = comingForCity(city)
  const top = coming.slice(0, 3)
  const kal = coming.length
    ? `<ul class="k">${top
        .map((p) => `<li><span class="row">${esc(p.shortName || p.name)} ${statusPill(p.status)}</span><span class="m">${esc(p.expectedOpening)}</span></li>`)
        .join('')}</ul><p class="m">${coming.length} tracked project${coming.length === 1 ? '' : 's'} coming${
        coming.length > 1 ? ', soonest target first' : ''
      }. Targets are not guarantees.</p>`
    : '<p class="m">No coming projects tracked here yet.</p>'
  return cardShell({
    fullPath: transitCityPath(city.id),
    title: `${name}’s metro, aaj aur kal`,
    kicker: city.state ? `${city.state}` : 'City',
    checked: METRO_CHECKED,
    body: `<section><h2>Aaj · running today</h2>${aaj}</section><section><h2>Kal · being built</h2>${kal}</section>`,
  })
}

// ---------------------------------------------------------------- project cards

function sizeText(project: Project): string | null {
  if (project.lengthKm !== undefined) return `${project.lengthKm.toLocaleString('en-IN')} km`
  return project.capacity ?? null
}

export function projectCard(project: Project): string {
  const meta = CATEGORY_META[project.category]
  const size = sizeText(project)
  const cost = project.estimatedCostCrore !== null ? esc(formatCrore(project.estimatedCostCrore)) : `<span class="m">${esc(NOT_VERIFIED)}</span>`
  return cardShell({
    fullPath: directoryPath(project),
    title: project.name,
    kicker: project.states.join(' · ') || 'India',
    checked: DATA_AS_OF,
    body: `<p><span class="cat" style="--c:${meta.color}"><i aria-hidden="true"></i>${esc(meta.label)}</span> ${statusPill(project.status)}</p>
      <dl>
        <div><dt>${project.status === 'Operational' ? 'Opened' : 'Expected opening'}</dt><dd>${esc(project.expectedOpening)}</dd></div>
        ${size ? `<div><dt>Size</dt><dd>${esc(size)}</dd></div>` : ''}
        <div><dt>Cost</dt><dd>${cost}</dd></div>
        <div><dt>Built by</dt><dd>${esc(project.sourceAgency)}</dd></div>
      </dl>
      ${project.status === 'Operational' ? '' : '<p class="m">Opening dates are targets, not guarantees.</p>'}`,
  })
}

// ---------------------------------------------------------------- all cards

export interface EmbedPage {
  path: string
  html: string
}

export function embedCities(feeds: LoadedFeed[]): TransitCity[] {
  return transitCities(feeds).filter((c) => c.id !== 'india')
}

export function embedCards(feeds: LoadedFeed[], projects: Project[] = PROJECTS): EmbedPage[] {
  return [
    ...embedCities(feeds).map((c) => ({ path: embedCityPath(c.id), html: cityCard(c) })),
    ...projects.map((p) => ({ path: embedProjectPath(p.id), html: projectCard(p) })),
  ]
}

// ---------------------------------------------------------------- the /embed page

export function embedSnippet(path: string, title: string): string {
  return `<iframe src="${SITE_URL}${path}" width="100%" height="${EMBED_HEIGHT}" style="border:0;max-width:600px" loading="lazy" title="${esc(title)}"></iframe>`
}

const EMBED_PAGE_CSS = `<style>
.embed-tool{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);margin:16px 0}
@media (min-width:900px){.embed-tool{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
.embed-tool label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
.embed-tool textarea{font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--text);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px;min-height:120px;width:100%;resize:vertical}
.embed-preview{border:1px dashed var(--line);border-radius:12px;padding:8px;background:var(--panel)}
.embed-preview iframe{display:block;width:100%;max-width:600px;border:0}
.embed-list{columns:2 260px;padding-left:18px}
</style>`

export function embedIndexPage(feeds: LoadedFeed[], projects: Project[] = PROJECTS): string {
  const cities = embedCities(feeds)
  const cityTitle = (c: TransitCity) => `${short(c.name)}’s metro, aaj aur kal`
  const first = cities.find((c) => c.id === 'mumbai') ?? cities[0]
  const firstPath = first ? embedCityPath(first.id) : embedProjectPath(projects[0].id)
  const firstTitle = first ? cityTitle(first) : projects[0].name
  const opt = (path: string, title: string, label: string) =>
    `<option value="${esc(path)}" data-title="${esc(title)}"${path === firstPath ? ' selected' : ''}>${esc(label)}</option>`
  const options = `<optgroup label="Cities: metro, aaj aur kal">${cities.map((c) => opt(embedCityPath(c.id), cityTitle(c), short(c.name))).join('')}</optgroup>
    <optgroup label="Projects">${[...projects].sort((a, b) => a.name.localeCompare(b.name)).map((p) => opt(embedProjectPath(p.id), p.name, p.name)).join('')}</optgroup>`
  const body = `${EMBED_PAGE_CSS}
    ${sideTabs('projects')}
    <section class="intro transit-hero"><p class="stamp">Embed cards</p><h1>Put Bharat Build on your page</h1>
      <p>Writing about a city’s metro or a big project? Add a small, always up-to-date card to your article or blog with one line of HTML. Each card shows only facts Bharat Build already shows, with the same honest labels (targets are not guarantees), and links back to the full page with every source.</p>
      <p><b>Free to use</b>, for news sites, blogs and anyone else. Please keep the credit and the “See sources on Bharat Build” link inside the card. The cards load nothing from other sites and set no cookies: no tracking, no ads.</p></section>
    <section class="embed-tool" aria-label="Make an embed card">
      <div>
        <label>Choose a card <select id="embed-pick">${options}</select></label>
        <p class="hint">Cities show metro running today (km from PIB, 28 Dec 2026) and the soonest coming projects. Projects show status, target, size and cost where sourced.</p>
        <label>Copy this into your page’s HTML <textarea id="embed-code" readonly rows="5">${esc(embedSnippet(firstPath, firstTitle))}</textarea></label>
        <p><button class="btn" type="button" id="embed-copy">Copy code</button> <span class="hint" id="embed-copied" role="status"></span></p>
      </div>
      <div class="embed-preview"><p class="hint">Live preview</p><iframe id="embed-frame" src="${esc(firstPath)}" height="${EMBED_HEIGHT}" loading="lazy" title="${esc(firstTitle)}"></iframe></div>
    </section>
    <section><h2>Every card</h2><p class="muted">Open a card to see it on its own, or use its address as the <code>src</code> of an iframe.</p>
      <h3>Cities (${cities.length})</h3><ul class="embed-list">${cities.map((c) => `<li><a href="${embedCityPath(c.id)}">${esc(cityTitle(c))}</a></li>`).join('')}</ul>
      <h3>Projects (${projects.length})</h3><ul class="embed-list">${[...projects]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => `<li><a href="${embedProjectPath(p.id)}">${esc(p.name)}</a></li>`)
        .join('')}</ul></section>
    <section class="credits"><h2>Good to know</h2><ul class="plain">
      <li>Cards fit 320 to 600 pixels wide and about 360 pixels tall, and follow the reader’s light or dark setting.</li>
      <li>Cards update when Bharat Build updates. Facts checked against linked sources on ${esc(formatDate(DATA_AS_OF))}; metro systems checked ${esc(formatDate(METRO_CHECKED))}.</li>
      <li>Cards are not shown in search results; search engines are pointed to the full page instead.</li>
    </ul></section>
    <script>(function(){var s=document.getElementById('embed-pick'),t=document.getElementById('embed-code'),f=document.getElementById('embed-frame'),b=document.getElementById('embed-copy'),m=document.getElementById('embed-copied');if(!s||!t||!f)return;var base=${JSON.stringify(SITE_URL)};function q(v){return v.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}function u(){var o=s.options[s.selectedIndex],ti=o.getAttribute('data-title')||o.text;f.src=s.value;f.title=ti;t.value='<iframe src="'+base+s.value+'" width="100%" height="${EMBED_HEIGHT}" style="border:0;max-width:600px" loading="lazy" title="'+q(ti)+'"></iframe>';if(m)m.textContent=''}s.addEventListener('change',u);if(b)b.addEventListener('click',function(){t.select();var done=function(){if(m)m.textContent='Copied.'};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.value).then(done,function(){document.execCommand('copy');done()})}else{document.execCommand('copy');done()}})})()</script>`
  return layout({
    meta: {
      path: embedPath,
      title: 'Embed cards: free Bharat Build cards for your article or blog | Bharat Build',
      description: 'Free embed cards for news sites and blogs: a city’s metro, aaj aur kal, or one infrastructure project, with a link back to the sources. No tracking.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Embed cards on Bharat Build',
    },
    active: embedPath,
    body,
  })
}
