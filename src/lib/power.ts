/**
 * "Bijli aur paani" (/bijli-paani): India's power and water, aaj aur kal. What runs today beside what is
 * being built, from official releases only. Plain HTML, readable without JavaScript.
 * Every figure comes from src/data/power.ts.
 */
import {
  BEING_BUILT,
  DAMS,
  INSTALLED_SPLIT,
  KIND_LABEL,
  LINK_ONLY_NOTES,
  NON_FOSSIL_SHARE,
  NUCLEAR_TARGET,
  PLANTS,
  POWER_CHECKED_ON,
  POWER_SOURCES,
  POWER_TOTAL,
  POWER_TOTAL_EARLIER,
  SOLAR_PARKS,
  UNDER_IMPLEMENTATION,
  WATER_PROJECTS,
  type Plant,
  type PlantKind,
  type PowerSource,
  type PrintedFigure,
  type WaterProject,
} from '../data/power'
import { PROJECTS } from '../data/projects'
import { formatDate } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout, statusBadge } from './staticPages'

export const powerPath = '/bijli-paani'

export function powerSource(id: string): PowerSource {
  const s = POWER_SOURCES.find((x) => x.id === id)
  if (!s) throw new Error(`Unknown power source ${id}`)
  return s
}

function cite(id: string): string {
  const s = powerSource(id)
  return `<a class="src" href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.publisher)}, ${esc(formatDate(s.published))}</a>`
}

function figureRow(f: PrintedFigure): string {
  return `<tr><th scope="row">${esc(f.label)}${f.hi ? ` <span lang="hi" class="muted">· ${esc(f.hi)}</span>` : ''}${
    f.note ? `<small>${esc(f.note)}</small>` : ''
  }</th><td class="pw-num"><b>${esc(f.value)}</b> ${esc(f.unit)}</td><td>${esc(f.asOn)}</td><td>${cite(f.source)}</td></tr>`
}

function figureTable(caption: string, rows: PrintedFigure[]): string {
  return `<div class="table-wrap"><table class="pw-table">
      <caption>${esc(caption)}</caption>
      <thead><tr><th scope="col">What</th><th scope="col">Figure, as printed</th><th scope="col">As on</th><th scope="col">Source</th></tr></thead>
      <tbody>${rows.map(figureRow).join('')}</tbody>
    </table></div>`
}

function kpi(f: PrintedFigure): string {
  return `<div><span lang="hi">${esc(f.hi ?? '')}</span><b>${esc(f.value)} <small>${esc(f.unit)}</small></b><span>${esc(f.label)}, ${esc(f.asOn)}</span><small>${cite(
    f.source,
  )}</small></div>`
}

function projectLinks(ids: string[] | undefined): string {
  const found = (ids ?? []).map((id) => PROJECTS.find((p) => p.id === id)).filter((p) => p !== undefined)
  if (!found.length) return ''
  return `<p class="pw-kal"><b>Kal:</b> ${found.map((p) => `<a href="${directoryPath(p)}">${esc(p.name)}</a>`).join(', ')} on the projects tracker</p>`
}

function plantCard(p: Plant): string {
  return `<li class="card pw-card pw-${p.kind}">
      <p class="badges">${statusBadge(p.status)}</p>
      <h4>${esc(p.name)}</h4>
      <p class="pw-meta">${esc(p.where)}${p.by ? ` · ${esc(p.by)}` : ''} · <b>${esc(p.capacity)}</b></p>
      <p><b>Today:</b> ${esc(p.today)} ${cite(p.todaySource)}</p>
      ${
        p.target
          ? `<p><b>Stated target:</b> ${esc(p.target.text)}${p.target.note ? ` <span class="muted">(${esc(p.target.note)})</span>` : ''} ${cite(p.target.source)}</p>`
          : p.status === 'Operational'
            ? ''
            : '<p><b>Stated target:</b> <span class="nv">Not published in the source</span></p>'
      }
      ${projectLinks(p.projectIds)}
    </li>`
}

function plantGroup(kind: PlantKind): string {
  const list = PLANTS.filter((p) => p.kind === kind)
  const label = KIND_LABEL[kind]
  return `<h3><span lang="hi">${esc(label.hi)}</span> · ${esc(label.en)}</h3>
    <ul class="cards pw-cards">${list.map(plantCard).join('')}</ul>`
}

function waterCard(w: WaterProject): string {
  return `<li class="card pw-card pw-water">
      <p class="badges">${statusBadge(w.status)}</p>
      <h4>${esc(w.name)}</h4>
      <p class="pw-meta">${esc(w.where)}</p>
      <ul class="plain">${w.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <p><b>Completion:</b> ${w.target.startsWith('Not published') ? `<span class="nv">${esc(w.target)}</span>` : esc(w.target)}</p>
      <p>${cite(w.source)}${w.link ? ` · ${cite(w.link)}` : ''}</p>
      ${projectLinks(w.projectIds)}
    </li>`
}

function sideHead(kind: 'aaj' | 'kal', en: string): string {
  return `<p class="stamp pw-side-${kind}">${kind === 'aaj' ? 'Aaj' : 'Kal'} · ${esc(en)}</p>`
}

function powerSection(): string {
  const operational = PLANTS.filter((p) => p.status === 'Operational').length
  const building = PLANTS.length - operational
  return `<section id="bijli" aria-labelledby="h-bijli">
      <h2 id="h-bijli"><span lang="hi">Bijli</span> · Power</h2>
      <div class="pw-aajkal">
        <div class="pw-side">
          ${sideHead('aaj', 'running today')}
          <div class="kpis pw-kpis">${kpi(POWER_TOTAL)}${kpi(NON_FOSSIL_SHARE)}</div>
          ${figureTable('Installed capacity by source. MNRE table “Sector-wise Achievement as on 30/11/2026”, in GW, as printed.', INSTALLED_SPLIT)}
          <p class="muted">Hybrid solar and hybrid wind rows of that table are left out: their cells do not line up with the table’s columns as published, so they are not shown as installed capacity. They are inside the table’s sub-totals.</p>
          <p class="pw-gap"><b>Coal, lignite, gas and diesel:</b> <span class="nv">Not in the PIB releases used here.</span> More detail: ${cite('cea-installed')} (linked only, as CEA’s reuse terms could not be read).</p>
          <p class="muted">Another PIB release gives an earlier total of <b>${esc(POWER_TOTAL_EARLIER.value)} ${esc(POWER_TOTAL_EARLIER.unit)}</b> as of ${esc(
            POWER_TOTAL_EARLIER.asOn,
          )} (${cite(POWER_TOTAL_EARLIER.source)}). Both are shown so you can see the dates.</p>
        </div>
        <div class="pw-side">
          ${sideHead('kal', 'being built')}
          ${figureTable('Being built, as stated in PIB releases', BEING_BUILT)}
          ${figureTable('Non-fossil capacity under implementation. Same MNRE table, “Under Implementation (GW)” column, as printed.', UNDER_IMPLEMENTATION)}
          <p class="muted">MNRE’s “under implementation” and the Ministry of Power’s “under construction” use different definitions and dates, so they are not added together.</p>
          <p><b>Target:</b> ${esc(NUCLEAR_TARGET.label)}, ${esc(NUCLEAR_TARGET.value)} ${esc(NUCLEAR_TARGET.unit)}. ${cite(NUCLEAR_TARGET.source)} <span class="muted">A target, not a promise.</span></p>
          <ul class="plain pw-links">${LINK_ONLY_NOTES.map((n) => `<li>${esc(n.text)} ${cite(n.source)}</li>`).join('')}</ul>
        </div>
      </div>
      <h3>Flagship projects</h3>
      <p class="muted">${operational} running and ${building} being built or partly running. Status is shown by shape and words: filled circle for operational, half circle for partly running, dashed circle for being built. Dates are as the source prints them.</p>
      ${(['hydro', 'nuclear', 'solar'] as PlantKind[]).map(plantGroup).join('')}
    </section>`
}

function solarParksSection(): string {
  const s = SOLAR_PARKS
  return `<section id="solar-parks" aria-labelledby="h-solar">
      <h2 id="h-solar"><span lang="hi">Solar park yojana</span> · Solar parks scheme</h2>
      <div class="kpis pw-kpis">
        <div><span>Sanctioned</span><b>${esc(s.sanctioned.parks)} <small>parks</small></b><span>${esc(s.sanctioned.mw)} MW sanctioned capacity, as of ${esc(s.sanctioned.asOn)}</span><small>${cite(
          s.sanctioned.source,
        )}</small></div>
        <div><span>Commissioned in parks during 2026</span><b>${esc(s.commissioned2026.mw)} <small>MW</small></b><span>${esc(s.commissioned2026.asOn)}</span><small>${cite(
          s.commissioned2026.source,
        )}</small></div>
        <div><span>Commissioned in parks so far</span><b>${esc(s.cumulativeLink.mw)} <small>MW</small></b><span>Lok Sabha, ${esc(s.cumulativeLink.asOn)}</span><small>${cite(
          s.cumulativeLink.source,
        )}</small></div>
      </div>
      <p class="muted">The backgrounder’s text says ${esc(s.sanctioned.parks)} parks, but its state-wise table prints a total of ${esc(
        s.tableTotalParks,
      )} parks for the same ${esc(s.sanctioned.mw)} MW. Both are shown as printed. The cumulative figure is from a Parliament answer, quoted with credit; read the full answer on sansad.in.</p>
    </section>`
}

function waterSection(): string {
  const d = DAMS
  return `<section id="paani" aria-labelledby="h-paani">
      <h2 id="h-paani"><span lang="hi">Paani</span> · Water and dams</h2>
      <div class="pw-aajkal">
        <div class="pw-side">
          ${sideHead('aaj', 'running today')}
          <div class="kpis pw-kpis">
            <div><span lang="hi">Chalu baandh</span><b>${esc(d.operational.value)}</b><span>Operational specified dams</span><small>${cite(d.operational.source)}</small></div>
            <div><span lang="hi">Jal bhandaran</span><b>${esc(d.liveStorage.value)} <small>BCM</small></b><span>${esc(d.liveStorage.note)}, ${esc(d.liveStorage.unit)}</span><small>${cite(
              d.liveStorage.source,
            )}</small></div>
            <div><span lang="hi">Purane baandh</span><b>${esc(d.overFifty.value)}</b><span>Specified dams over fifty years old</span><small>${cite(d.overFifty.source)}</small></div>
          </div>
          <p class="muted">Under the Dam Safety Act, 2021, dams are listed in the ${esc(d.register)}. Total specified dams: <b>${esc(d.specified.value)}</b> (${cite(
            d.specified.source,
          )}).</p>
        </div>
        <div class="pw-side">
          ${sideHead('kal', 'being built')}
          <div class="kpis pw-kpis"><div><span lang="hi">Ban rahe baandh</span><b>${esc(d.underConstruction.value)}</b><span>Specified dams under construction</span><small>${cite(
            d.underConstruction.source,
          )}</small></div></div>
        </div>
      </div>
      <h3>Big water projects</h3>
      <ul class="cards pw-cards">${WATER_PROJECTS.map(waterCard).join('')}</ul>
    </section>`
}

function credits(): string {
  return `<section class="credits"><h2>How this page is made</h2>
      <ul class="plain">
        <li>Only official sources are used: PIB releases and backgrounders, and ministry or operator pages for links. No news reports, no estimates.</li>
        <li>Figures are copied exactly as printed, with the date the source gives. Nothing is added up or rounded. Where a figure is missing, the page says “Not published”.</li>
        <li>Targets are what a release states. They are not promises, and a passed date is flagged rather than hidden.</li>
        <li><b>Reuse:</b> PIB material may be reproduced free of charge with prominent credit, which is why most figures come from PIB. Parliament (sansad.in), NHPC, NTPC, THDC, BBMB and CEA are linked, not copied, because their terms need permission or could not be read. One Lok Sabha figure (solar parks commissioned) is quoted with credit.</li>
        <li>Checked on ${esc(formatDate(POWER_CHECKED_ON))}. Spotted a mistake? <a href="https://github.com/Shenick7/India-infra-map/issues/new?title=Bijli%20aur%20paani%20correction" rel="noopener" target="_blank">Report a correction</a>.</li>
      </ul>
      <h3>Sources</h3>
      <ol class="sources">${POWER_SOURCES.map(
        (s) =>
          `<li><a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.publisher)}: ${esc(s.title)}</a>, ${
            s.undated ? `undated page, read ${esc(formatDate(s.published))}` : esc(formatDate(s.published))
          }${s.reuse === 'link-only' ? ' <span class="tag">Linked only</span>' : ' <span class="tag">PIB, reproduced with credit</span>'}</li>`,
      ).join('')}</ol>
    </section>`
}

export function powerBody(): string {
  return `<section class="intro pw-hero">
      <p class="stamp"><span lang="hi">Bijli aur paani</span> · Power and water</p>
      <h1>India’s power and water: what runs today, and what is being built</h1>
      <p><b>Aaj</b> is the capacity and the dams that already work. <b>Kal</b> is what is under construction, with a target date only where an official source states one. Every figure links to the PIB release or official page it comes from.</p>
      <nav class="bj-jump" aria-label="Sections"><a href="#bijli">Power</a><a href="#solar-parks">Solar parks</a><a href="#paani">Water</a></nav>
    </section>
    ${powerSection()}
    ${solarParksSection()}
    ${waterSection()}
    <section class="pw-budget">
      <h2>What the Budget gives power and water</h2>
      <p>See the Union Budget figures for the power and water ministries: <a href="/budget#power">Budget: power</a> · <a href="/budget#water">Budget: water</a>.</p>
    </section>
    ${credits()}`
}

export function powerPage(): string {
  return layout({
    meta: {
      path: powerPath,
      title: 'Bijli aur paani: India’s power and water, aaj aur kal | Bharat Build',
      description:
        'India’s installed power capacity, power plants and dams being built, and the solar parks scheme, from official PIB releases, with every figure linked to its source.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build: Bijli aur paani',
    },
    active: powerPath,
    body: powerBody(),
  })
}

export const POWER_CSS = `
.pw-hero{border-left:4px solid var(--accent);padding-left:14px}
.pw-aajkal{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;align-items:start}
.pw-side{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px;min-width:0}
.pw-side .stamp{margin-bottom:8px}.pw-side-kal{border-style:dotted;color:var(--accent);border-color:var(--accent)}
.pw-side .kpis div{background:var(--bg)}
.pw-kpis{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));margin:8px 0 12px}.pw-kpis b{font-size:26px}.pw-kpis b small{font-size:14px;color:var(--muted)}
.pw-kpis small{display:block;font-size:12px;margin-top:4px}
.pw-table{margin:0}.pw-table th small{display:block;font-weight:400;color:var(--muted);font-size:12px}
.pw-table .pw-num{white-space:nowrap}.pw-side .table-wrap{margin:8px 0}
.pw-gap{border-left:3px dashed var(--warn);padding-left:10px}
.pw-card h4{margin:4px 0;font-size:17px}.pw-meta{font-size:13px;color:var(--muted);margin:0 0 6px}
.pw-card p{margin:6px 0}.pw-card .src{white-space:normal}
.pw-hydro{border-top:3px solid var(--accent)}.pw-nuclear{border-top:3px solid #b18cff}.pw-solar{border-top:3px solid var(--warn)}.pw-water{border-top:3px solid var(--ok)}
.pw-kal{font-size:14px;border-top:1px dashed var(--line);padding-top:6px}
.pw-links li{margin:6px 0}
`
