import type { City, LatLng, Project } from '../data/types'
import { CATEGORY_META } from '../data/types'
import { formatHours, hasTimeComparison, hoursSaved, savesLabel } from './filters'
import { stateInYear, summarizeYear } from './timeline'
import { cityPath, openSummary, projectPath, SITE_URL, typeLabel } from './share'

/**
 * Share cards are plain SVG strings so the same drawing code runs in the browser
 * (converted to PNG with a canvas) and at build time (converted with resvg).
 * The mini map draws only project lines and city dots, never country outlines.
 */

export interface CardSize {
  width: number
  height: number
}

export const OG_SIZE: CardSize = { width: 1200, height: 630 }
export const SQUARE_SIZE: CardSize = { width: 1080, height: 1080 }

const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const BG = '#07090d'
const TEXT = '#e8eef7'
const MUTED = '#8b97a8'
const HOST = SITE_URL.replace(/^https:\/\//, '')

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Greedy word wrap by an approximate character budget. */
export function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (next.length <= maxChars || !current) {
      current = next
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[\s,;:–-]+$/, '')}…`
    return kept
  }
  return lines
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

function mercator([lat, lng]: LatLng): [number, number] {
  const rad = (lat * Math.PI) / 180
  return [(lng + 180) / 360, (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2]
}

/** Returns a function that maps lat/lng into the box, keeping the aspect ratio. */
export function makeProjector(points: LatLng[], box: Box, padRatio = 0.08) {
  const xy = points.map(mercator)
  let minX = Math.min(...xy.map((p) => p[0]))
  let maxX = Math.max(...xy.map((p) => p[0]))
  let minY = Math.min(...xy.map((p) => p[1]))
  let maxY = Math.max(...xy.map((p) => p[1]))
  const spanFloor = 0.0004
  if (maxX - minX < spanFloor) {
    minX -= spanFloor
    maxX += spanFloor
  }
  if (maxY - minY < spanFloor) {
    minY -= spanFloor
    maxY += spanFloor
  }
  const padX = (maxX - minX) * padRatio
  const padY = (maxY - minY) * padRatio
  minX -= padX
  maxX += padX
  minY -= padY
  maxY += padY
  const scale = Math.min(box.w / (maxX - minX), box.h / (maxY - minY))
  const offX = box.x + (box.w - (maxX - minX) * scale) / 2
  const offY = box.y + (box.h - (maxY - minY) * scale) / 2
  return (point: LatLng): [number, number] => {
    const [x, y] = mercator(point)
    return [offX + (x - minX) * scale, offY + (y - minY) * scale]
  }
}

function linesOf(project: Project): LatLng[][] {
  return project.segments ?? [project.waypoints]
}

/** SVG path for a project's lines, or null when it falls outside the box (keeps renderers happy). */
function pathFor(project: Project, project_: (p: LatLng) => [number, number], box: Box): string | null {
  const lines = linesOf(project).map((line) => line.map(project_))
  const xs = lines.flat().map((p) => p[0])
  const ys = lines.flat().map((p) => p[1])
  const margin = 40
  if (
    Math.max(...xs) < box.x - margin ||
    Math.min(...xs) > box.x + box.w + margin ||
    Math.max(...ys) < box.y - margin ||
    Math.min(...ys) > box.y + box.h + margin
  ) {
    return null
  }
  return lines
    .map((line) =>
      line
        .map(([x, y], i) => {
          const cx = Math.max(box.x - margin * 4, Math.min(box.x + box.w + margin * 4, x))
          const cy = Math.max(box.y - margin * 4, Math.min(box.y + box.h + margin * 4, y))
          return `${i === 0 ? 'M' : 'L'}${cx.toFixed(1)} ${cy.toFixed(1)}`
        })
        .join(' '),
    )
    .join(' ')
}

/** Reference cities drawn on national maps so the lines read as India at a glance. */
const REFERENCE_CITIES: Array<{ name: string; at: LatLng; anchor: 'start' | 'end' }> = [
  { name: 'Delhi', at: [28.61, 77.21], anchor: 'end' },
  { name: 'Mumbai', at: [19.08, 72.88], anchor: 'end' },
  { name: 'Kolkata', at: [22.57, 88.36], anchor: 'start' },
  { name: 'Chennai', at: [13.08, 80.27], anchor: 'start' },
  { name: 'Bengaluru', at: [12.97, 77.59], anchor: 'end' },
  { name: 'Hyderabad', at: [17.39, 78.49], anchor: 'start' },
]

interface MapLayerOptions {
  all: Project[]
  highlight: Set<string>
  box: Box
  focus?: LatLng[]
  dimOthers?: boolean
  styleFor?: (project: Project) => { opacity: number; dash?: string; width: number }
  labels?: Array<{ name: string; at: LatLng; anchor: 'start' | 'end' }>
}

function mapLayer({ all, highlight, box, focus, dimOthers = true, styleFor, labels }: MapLayerOptions): string {
  const points = focus && focus.length ? focus : all.flatMap((p) => linesOf(p).flat())
  const project_ = makeProjector(points, box)
  const clipId = `clip${Math.round(box.x)}${Math.round(box.y)}`
  const parts: string[] = [
    `<defs><clipPath id="${clipId}"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="28"/></clipPath>`,
    `<filter id="glow" filterUnits="userSpaceOnUse" x="0" y="0" width="2000" height="2000"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`,
    `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="28" fill="#0b1018" stroke="rgba(232,238,247,0.08)"/>`,
    `<g clip-path="url(#${clipId})" fill="none" stroke-linecap="round" stroke-linejoin="round">`,
  ]
  const ordered = [...all].sort((a, b) => Number(highlight.has(a.id)) - Number(highlight.has(b.id)))
  for (const project of ordered) {
    const color = CATEGORY_META[project.category].color
    const on = highlight.has(project.id)
    const style = styleFor
      ? styleFor(project)
      : { opacity: on ? 1 : dimOthers ? 0.16 : 0.6, width: on ? 7 : 3 }
    const dash = style.dash ? ` stroke-dasharray="${style.dash}"` : ''
    const d = pathFor(project, project_, box)
    if (!d) continue
    parts.push(
      `<path d="${d}" stroke="${color}" stroke-width="${style.width}" stroke-opacity="${style.opacity}"${dash}${on ? ' filter="url(#glow)"' : ''}/>`,
    )
  }
  for (const project of all) {
    if (!highlight.has(project.id)) continue
    const [x, y] = project_(project.pin)
    parts.push(
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${CATEGORY_META[project.category].color}" stroke="${BG}" stroke-width="3"/>`,
    )
  }
  const cityLabels = labels ?? (focus && focus.length ? [] : REFERENCE_CITIES)
  for (const label of cityLabels) {
    const [x, y] = project_(label.at)
    if (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h) continue
    const dx = label.anchor === 'end' ? -10 : 10
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${MUTED}"/>`)
    parts.push(text(Math.round(x + dx), Math.round(y + 6), label.name, 17, { fill: MUTED, anchor: label.anchor }))
  }
  parts.push('</g>')
  return parts.join('')
}

function frame(size: CardSize, body: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}">`,
    `<defs><radialGradient id="bgGlow" cx="15%" cy="0%" r="80%"><stop offset="0" stop-color="#3ee0ff" stop-opacity="0.10"/><stop offset="1" stop-color="#3ee0ff" stop-opacity="0"/></radialGradient></defs>`,
    `<rect width="100%" height="100%" fill="${BG}"/><rect width="100%" height="100%" fill="url(#bgGlow)"/>`,
    body,
    '</svg>',
  ].join('')
}

function text(x: number, y: number, value: string, size: number, opts: { weight?: number; fill?: string; anchor?: string; spacing?: number } = {}): string {
  const weight = opts.weight ?? 400
  const fill = opts.fill ?? TEXT
  const anchor = opts.anchor ? ` text-anchor="${opts.anchor}"` : ''
  const spacing = opts.spacing ? ` letter-spacing="${opts.spacing}"` : ''
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}"${anchor}${spacing}>${escapeXml(value)}</text>`
}

function brandRow(x: number, y: number, path: string): string {
  return [
    `<defs><linearGradient id="brand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0b429"/><stop offset="1" stop-color="#3ee0ff"/></linearGradient></defs>`,
    `<rect x="${x}" y="${y - 26}" width="34" height="34" rx="9" fill="url(#brand)"/>`,
    `<text x="${x + 48}" y="${y - 4}" font-family="${FONT}" font-size="26" font-weight="700" fill="${TEXT}">Bharat Build<tspan dx="12" font-size="19" font-weight="400" fill="${MUTED}">· A Shenick Jain Product</tspan></text>`,
    text(x + 48, y + 22, `${HOST}${path}`, 19, { fill: MUTED }),
  ].join('')
}

function statusPill(x: number, y: number, project: Project): string {
  const label = project.status
  const width = 26 + label.length * 11
  const color =
    project.status === 'Operational'
      ? '#3dffa8'
      : project.status === 'Partially Open'
        ? '#f0b429'
        : project.status === 'Planned'
          ? '#c084fc'
          : '#3ee0ff'
  return `<rect x="${x}" y="${y - 28}" width="${width}" height="40" rx="20" fill="rgba(255,255,255,0.07)"/>${text(x + 13, y - 1, label, 20, { weight: 600, fill: color })}`
}

function timeBars(x: number, y: number, w: number, project: Project): string {
  const before = project.travelTimeBeforeHours ?? 0
  const after = project.travelTimeAfterHours ?? 0
  const color = CATEGORY_META[project.category].color
  const afterW = Math.max(10, (after / Math.max(before, 0.1)) * w)
  return [
    text(x, y, savesLabel(project), 52, { weight: 800, fill: color }),
    text(x, y + 46, 'Today', 20, { fill: MUTED }),
    `<rect x="${x + 90}" y="${y + 30}" width="${w - 90}" height="16" rx="8" fill="rgba(232,238,247,0.30)"/>`,
    text(x + w + 14, y + 46, formatHours(before), 22, { weight: 700 }),
    text(x, y + 84, 'After', 20, { fill: MUTED }),
    `<rect x="${x + 90}" y="${y + 68}" width="${Math.max(10, afterW - 90)}" height="16" rx="8" fill="${color}"/>`,
    text(x + w + 14, y + 84, formatHours(after), 22, { weight: 700 }),
  ].join('')
}

export function projectCardSvg(project: Project, all: Project[], size: CardSize = OG_SIZE): string {
  const color = CATEGORY_META[project.category].color
  const square = size.height >= size.width
  const highlight = new Set([project.id])
  const parts: string[] = []
  const pad = 64
  let tx: number
  let ty: number
  let textW: number
  if (square) {
    parts.push(mapLayer({ all, highlight, box: { x: pad, y: 150, w: size.width - pad * 2, h: 470 } }))
    tx = pad
    ty = 700
    textW = size.width - pad * 2
    parts.push(brandRow(pad, 92, projectPath(project)))
  } else {
    parts.push(mapLayer({ all, highlight, box: { x: 700, y: 48, w: 452, h: 534 } }))
    tx = pad
    ty = 170
    textW = 590
    parts.push(brandRow(pad, 92, projectPath(project)))
  }
  parts.push(text(tx, ty, `${CATEGORY_META[project.category].label.toUpperCase()} · ${typeLabel(project).toUpperCase()}`, 20, { weight: 600, fill: color, spacing: 2 }))
  const titleLines = wrapText(project.name, square ? 34 : 26, 2)
  titleLines.forEach((line, i) => parts.push(text(tx, ty + 56 + i * 54, line, 46, { weight: 800 })))
  let cursor = ty + 56 + titleLines.length * 54 + 16
  parts.push(statusPill(tx, cursor + 14, project))
  cursor += 70
  if (hasTimeComparison(project)) {
    parts.push(timeBars(tx, cursor + 40, textW - 110, project))
    cursor += 150
  } else {
    parts.push(text(tx, cursor + 30, 'Opens', 20, { fill: MUTED }))
    wrapText(project.expectedOpening, square ? 44 : 36, 2).forEach((line, i) =>
      parts.push(text(tx, cursor + 66 + i * 36, line, 30, { weight: 700 })),
    )
    cursor += 140
  }
  const facts = [
    project.lengthKm !== undefined ? `${project.lengthKm} km` : null,
    project.estimatedCostCrore !== null ? `₹${project.estimatedCostCrore.toLocaleString('en-IN')} cr` : null,
    project.sourceAgency,
  ].filter(Boolean) as string[]
  parts.push(text(tx, Math.min(cursor + 10, size.height - 40), facts.join('  ·  '), 22, { fill: MUTED }))
  return frame(size, parts.join(''))
}

export function cityCardSvg(city: City, nearby: Project[], all: Project[], size: CardSize = SQUARE_SIZE): string {
  const square = size.height >= size.width
  const pad = 64
  const ranked = [...nearby].sort((a, b) => hoursSaved(b) - hoursSaved(a) || a.name.localeCompare(b.name))
  const highlight = new Set(ranked.map((p) => p.id))
  const focus = ranked.flatMap((p) => linesOf(p).flat())
  const parts: string[] = [brandRow(pad, 92, cityPath(city))]
  const listMax = square ? 6 : 4
  let listX: number
  let listY: number
  if (square) {
    parts.push(text(pad, 196, `Near ${city.name}`, 60, { weight: 800 }))
    parts.push(text(pad, 240, `${ranked.length} projects · ${openSummary(ranked).replaceAll(', ', ' · ').replace('still coming', 'coming')}`, 26, { fill: MUTED }))
    parts.push(mapLayer({ all, highlight, box: { x: pad, y: 280, w: size.width - pad * 2, h: 380 }, focus: focus.length ? focus : [[city.lat, city.lng]], labels: [{ name: city.name, at: [city.lat, city.lng], anchor: 'start' }] }))
    listX = pad
    listY = 724
  } else {
    parts.push(text(pad, 196, `Near ${city.name}`, 54, { weight: 800 }))
    parts.push(text(pad, 236, `${ranked.length} projects · ${openSummary(ranked).replaceAll(', ', ' · ').replace('still coming', 'coming')}`, 24, { fill: MUTED }))
    parts.push(mapLayer({ all, highlight, box: { x: 720, y: 48, w: 432, h: 534 }, focus: focus.length ? focus : [[city.lat, city.lng]], labels: [{ name: city.name, at: [city.lat, city.lng], anchor: 'start' }] }))
    listX = pad
    listY = 300
  }
  ranked.slice(0, listMax).forEach((project, i) => {
    const y = listY + i * 54
    const color = CATEGORY_META[project.category].color
    parts.push(`<circle cx="${listX + 9}" cy="${y - 8}" r="9" fill="${color}"/>`)
    parts.push(text(listX + 32, y, wrapText(project.shortName, square ? 32 : 26, 1)[0], 28, { weight: 700 }))
    const saved = hoursSaved(project)
    parts.push(text(square ? size.width - pad : 690, y, saved > 0 ? savesLabel(project, 'saves') : project.status.toLowerCase(), 24, { fill: saved > 0 ? color : MUTED, anchor: 'end' }))
  })
  if (ranked.length > listMax) {
    parts.push(text(listX + 32, listY + listMax * 54, `+ ${ranked.length - listMax} more on the map`, 22, { fill: MUTED }))
  }
  return frame(size, parts.join(''))
}

export function yearCardSvg(year: number, all: Project[], size: CardSize = OG_SIZE): string {
  const square = size.height >= size.width
  const pad = 64
  const summary = summarizeYear(all, year)
  const styleFor = (project: Project) => {
    const state = stateInYear(project, year)
    if (state === 'open') return { opacity: 1, width: 5 }
    if (state === 'partial') return { opacity: 0.75, width: 4, dash: '14 8' }
    return { opacity: 0.22, width: 3, dash: '3 9' }
  }
  const parts: string[] = [brandRow(pad, 92, `/?year=${year}`)]
  const box = square ? { x: pad, y: 330, w: size.width - pad * 2, h: 560 } : { x: 640, y: 40, w: 520, h: 550 }
  parts.push(mapLayer({ all, highlight: new Set(), box, styleFor }))
  parts.push(text(pad, 210, `India by ${year}`, square ? 84 : 72, { weight: 800 }))
  const stats = [
    { n: summary.open, label: 'fully open', color: '#3dffa8' },
    { n: summary.partial, label: 'partly open', color: '#f0b429' },
    { n: summary.coming, label: 'still coming', color: MUTED },
  ]
  stats.forEach((stat, i) => {
    const x = pad + i * (square ? 300 : 180)
    parts.push(text(x, 290, String(stat.n), 52, { weight: 800, fill: stat.color }))
    parts.push(text(x, 320, stat.label, 20, { fill: MUTED }))
  })
  if (!square) {
    const fresh = summary.newlyOpen.slice(0, 4)
    if (fresh.length) {
      parts.push(text(pad, 392, `Due to open fully in ${year}`, 22, { fill: MUTED }))
      fresh.forEach((p, i) => parts.push(text(pad, 432 + i * 38, wrapText(p.shortName, 34, 1)[0], 26, { weight: 700 })))
    }
    parts.push(text(pad, 590, 'Targets as announced; dates can move.', 18, { fill: MUTED }))
  } else {
    parts.push(text(pad, size.height - 60, 'Targets as announced; dates can move.', 22, { fill: MUTED }))
  }
  return frame(size, parts.join(''))
}

/** Site preview: every corridor, styled by status (solid open, dashed being built, dotted planned). */
export function homeCardSvg(all: Project[], size: CardSize = OG_SIZE): string {
  const pad = 64
  const styleFor = (project: Project) => {
    if (project.status === 'Operational' || project.status === 'Partially Open') return { opacity: 1, width: 5 }
    if (project.status === 'Under Construction') return { opacity: 0.85, width: 4, dash: '14 8' }
    return { opacity: 0.45, width: 3, dash: '3 9' }
  }
  const counts = {
    expressway: all.filter((p) => p.category === 'expressway').length,
    hsr: all.filter((p) => p.category === 'hsr').length,
    metro: all.filter((p) => p.category === 'metro').length,
    airport: all.filter((p) => p.category === 'airport').length,
    other: all.filter((p) => ['rail', 'bridge', 'port'].includes(p.category)).length,
  }
  const parts: string[] = [brandRow(pad, 92, '')]
  parts.push(mapLayer({ all, highlight: new Set(), box: { x: 640, y: 40, w: 520, h: 550 }, styleFor }))
  parts.push(text(pad, 220, `${all.length} flagship projects,`, 54, { weight: 800 }))
  parts.push(text(pad, 284, 'one map of India', 54, { weight: 800 }))
  const rows: Array<[string, number, string]> = [
    ['Expressways', counts.expressway, CATEGORY_META.expressway.color],
    ['Bullet train corridors', counts.hsr, CATEGORY_META.hsr.color],
    ['Metro lines', counts.metro, CATEGORY_META.metro.color],
    ['Airports', counts.airport, CATEGORY_META.airport.color],
    ['Rail, bridges & ports', counts.other, CATEGORY_META.rail.color],
  ]
  rows.forEach(([label, n, color], i) => {
    const y = 360 + i * 46
    parts.push(`<circle cx="${pad + 9}" cy="${y - 8}" r="9" fill="${color}"/>`)
    parts.push(text(pad + 32, y, `${n} ${label}`, 28, { weight: 600 }))
  })
  parts.push(text(pad, 572, 'Status, opening targets and sources · free, no login', 20, { fill: MUTED }))
  return frame(size, parts.join(''))
}

export function tripCardSvg(
  fromName: string,
  toName: string,
  matches: Project[],
  all: Project[],
  size: CardSize = SQUARE_SIZE,
): string {
  const pad = 64
  const highlight = new Set(matches.map((p) => p.id))
  const parts: string[] = [brandRow(pad, 92, '')]
  parts.push(text(pad, 178, 'FROM → TO TRIP CHECKER', 22, { weight: 700, fill: '#3ee0ff' }))
  const titleLines = wrapText(`${fromName} → ${toName}`, 24, 2)
  titleLines.forEach((line, i) => parts.push(text(pad, 240 + i * 64, line, 56, { weight: 800 })))

  const mapY = titleLines.length > 1 ? 350 : 290
  const mapH = 350
  parts.push(mapLayer({ all, highlight, box: { x: pad, y: mapY, w: size.width - pad * 2, h: mapH } }))

  const listY = mapY + mapH + 56
  if (matches.length === 0) {
    parts.push(text(pad, listY, 'No direct flagship corridor in the current dataset.', 26, { fill: MUTED }))
  } else {
    matches.slice(0, 4).forEach((project, i) => {
      const y = listY + i * 64
      const color = CATEGORY_META[project.category].color
      const saved = hoursSaved(project)
      const right =
        hasTimeComparison(project) && saved > 0
          ? `${formatHours(project.travelTimeBeforeHours ?? 0)} → ${formatHours(project.travelTimeAfterHours ?? 0)} (${savesLabel(project, 'saves')})`
          : project.status
      parts.push(`<circle cx="${pad + 9}" cy="${y - 8}" r="9" fill="${color}"/>`)
      parts.push(text(pad + 32, y, wrapText(project.shortName, 30, 1)[0], 26, { weight: 700 }))
      parts.push(text(size.width - pad, y, right, 22, { fill: saved > 0 ? color : MUTED, anchor: 'end' }))
    })
  }
  parts.push(text(pad, size.height - 56, 'Curated public targets & sourced comparisons · free, no login', 20, { fill: MUTED }))
  return frame(size, parts.join(''))
}
