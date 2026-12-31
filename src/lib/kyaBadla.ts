/**
 * "Kya badla is hafte": the weekly page of what opened, moved, got delayed or was approved,
 * from official releases only (src/data/kyaBadla.ts). Plain HTML, no JavaScript needed to read it.
 */
import { CHANGE_LABEL, EDITIONS, type ChangeItem, type ChangeKind, type Edition } from '../data/kyaBadla'
import { PROJECTS } from '../data/projects'
import { formatDate } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout } from './staticPages'

export const kyaBadlaPath = '/kya-badla'
export const editionPath = (e: Pick<Edition, 'from'>) => `/kya-badla/${e.from}`
export const whatsappTextPath = '/kya-badla/whatsapp.txt'

const KIND_ORDER: ChangeKind[] = ['opened', 'moved', 'delayed', 'approved', 'milestone']
const KIND_ICON: Record<ChangeKind, string> = { opened: '●', moved: '↗', delayed: '⏸', approved: '✓', milestone: '#' }

export function latestEdition(editions: Edition[] = EDITIONS): Edition {
  return [...editions].sort((a, b) => b.from.localeCompare(a.from))[0]
}

export function editionRange(e: Edition): string {
  const [fy, fm] = e.from.split('-')
  const [ty, tm, td] = e.to.split('-')
  const from = formatDate(e.from)
  if (fy === ty && fm === tm) return `${Number(e.from.slice(8))}–${Number(td)} ${from.split(' ')[1]} ${ty}`
  return `${from} – ${formatDate(e.to)}`
}

function sortItems(items: ChangeItem[]): ChangeItem[] {
  return [...items].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind))
}

function itemCard(item: ChangeItem): string {
  const label = CHANGE_LABEL[item.kind]
  const project = item.projectId ? PROJECTS.find((p) => p.id === item.projectId) : undefined
  return `<li class="card kb-item kb-${item.kind}">
    <p class="kb-kind"><span aria-hidden="true">${KIND_ICON[item.kind]}</span> <b lang="hi">${esc(label.hi)}</b> <span>${esc(label.en)}</span></p>
    <h3>${esc(item.title)}</h3>
    <p class="kb-meta">${item.eventDate ? `<span>${esc(formatDate(item.eventDate))}</span>` : '<span class="nv">Release gives no date for this</span>'}${
      item.where ? ` · <span>${esc(item.where)}</span>` : ''
    }</p>
    <p>${esc(item.summary)}</p>
    <p class="kb-src"><span class="tag">Official</span> <a href="${esc(item.source.url)}" rel="noopener" target="_blank">${esc(item.source.publisher)}: ${esc(
      item.source.title,
    )}</a>, ${esc(formatDate(item.source.published))}</p>
    ${project ? `<p class="kb-kal"><b>Kal:</b> <a href="${directoryPath(project)}">${esc(project.name)}</a> on the projects tracker</p>` : ''}
  </li>`
}

/** Plain text for a WhatsApp Channel post. No links except Bharat Build's own page. */
export function whatsappText(e: Edition): string {
  const lines = sortItems(e.items).map((i) => `${KIND_ICON[i.kind]} ${CHANGE_LABEL[i.kind].hi}: ${i.title}`)
  return [
    `Bharat Build · Kya badla is hafte`,
    editionRange(e),
    '',
    ...lines,
    '',
    'Sirf official releases se (PIB and ministries). Details and source links:',
    `${SITE_URL}${editionPath(e)}`,
    '',
    'Aaj aur kal, ek jagah. A Shenick Jain Product.',
  ].join('\n')
}

function counts(e: Edition): string {
  return KIND_ORDER.map((k) => ({ k, n: e.items.filter((i) => i.kind === k).length }))
    .filter((x) => x.n > 0)
    .map((x) => `<div><b>${x.n}</b><span lang="hi">${esc(CHANGE_LABEL[x.k].hi)}</span></div>`)
    .join('')
}

function nextEditionNote(e: Edition): string {
  const next = new Date(`${e.to}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  const from = next.toISOString().slice(0, 10)
  next.setUTCDate(next.getUTCDate() + 6)
  return `Next edition covers ${formatDate(from)} to ${formatDate(next.toISOString().slice(0, 10))}, once that week’s official releases have been read.`
}

function editionBody(e: Edition, isLatest: boolean, all: Edition[]): string {
  const older = all.filter((x) => x.from !== e.from).sort((a, b) => b.from.localeCompare(a.from))
  return `<section class="intro kb-hero">
      <p class="stamp"><span lang="hi">Kya badla is hafte</span> · What changed this week</p>
      <h1>${esc(editionRange(e))}</h1>
      <p>What opened, moved forward, got delayed or was approved in India’s roads, rail, metro, airports and ports, <b>only from official releases</b>: PIB, ministries and operators. Every item links to the release it comes from. Read on ${esc(formatDate(e.checkedOn))}.</p>
      ${e.note ? `<p class="muted">${esc(e.note)}</p>` : ''}
      <div class="kpis kb-kpis">${counts(e)}</div>
    </section>
    <h2>This edition</h2>
    <ul class="cards kb-list">${sortItems(e.items).map(itemCard).join('')}</ul>
    <section class="kb-share">
      <h2>Share it</h2>
      <p class="muted">Ready-made text for a WhatsApp Channel or group. It carries only Bharat Build’s own link; the official sources are on this page.</p>
      <textarea id="kb-text" readonly rows="14" aria-label="Text to share">${esc(whatsappText(e))}</textarea>
      <p><button class="btn" type="button" data-copy="kb-text">Copy text</button> <a class="btn ghost" href="${whatsappTextPath}">Plain text file</a></p>
    </section>
    ${isLatest ? `<p class="muted">${esc(nextEditionNote(e))}</p>` : `<p><a href="${kyaBadlaPath}">See the latest edition</a></p>`}
    ${
      older.length
        ? `<h2>Earlier editions</h2><ul class="events">${older.map((x) => `<li><a href="${editionPath(x)}">${esc(editionRange(x))}</a> · ${x.items.length} items</li>`).join('')}</ul>`
        : ''
    }
    <section class="credits"><h2>How this page is made</h2>
      <ul class="plain">
        <li>Only official releases are used. News reports, social posts and estimates are left out, even when they are newer.</li>
        <li>Figures are copied as the release states them. Where a release gives no date, the item says so.</li>
        <li>An item that touches a project on the tracker links to it, so you can see what is running today next to what is still being built.</li>
        <li>Spotted a mistake? <a href="https://github.com/Shenick7/India-infra-map/issues/new" rel="noopener" target="_blank">Report a correction</a>.</li>
      </ul>
    </section>`
}

function pageMeta(e: Edition, path: string) {
  return {
    path,
    title: `Kya badla is hafte: ${editionRange(e)} | Bharat Build`,
    description: `What opened, moved, got delayed or was approved in Indian infrastructure, ${editionRange(e)}, from official releases only.`,
    image: `${SITE_URL}/og/home.png`,
    imageAlt: 'Bharat Build',
  }
}

export function kyaBadlaPages(editions: Edition[] = EDITIONS): { path: string; html: string }[] {
  const latest = latestEdition(editions)
  const pages = [
    { path: kyaBadlaPath, html: layout({ meta: pageMeta(latest, kyaBadlaPath), active: kyaBadlaPath, body: editionBody(latest, true, editions) }) },
  ]
  for (const e of editions) {
    const path = editionPath(e)
    pages.push({ path, html: layout({ meta: { ...pageMeta(e, path), canonical: e === latest ? kyaBadlaPath : undefined }, active: kyaBadlaPath, body: editionBody(e, e === latest, editions) }) })
  }
  return pages
}

export const KYA_BADLA_CSS = `
.kb-hero{border-left:4px solid #3dffa8;padding-left:14px}
.kb-hero h1{font-size:clamp(28px,5vw,44px);margin:8px 0}
.kb-kpis{margin-top:12px}
.kb-kind{display:flex;gap:8px;align-items:baseline;margin:0 0 4px;font-size:13px;color:var(--muted)}
.kb-kind b{color:var(--text);font-size:14px}
.kb-item h3{margin:0 0 4px;font-size:17px}
.kb-meta{font-size:13px;color:var(--muted);margin:0 0 6px}
.kb-src{font-size:13px}.kb-kal{font-size:14px;border-top:1px dashed var(--line);padding-top:6px}
.kb-opened{border-top:3px solid var(--ok)}.kb-moved{border-top:3px solid var(--accent)}.kb-delayed{border-top:3px solid var(--warn)}.kb-approved{border-top:3px solid #b18cff}.kb-milestone{border-top:3px solid var(--line)}
.kb-share textarea{width:100%;font:14px/1.5 ui-monospace,Menlo,monospace;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:10px}
`
