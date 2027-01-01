/**
 * Reads the text of the Airports Authority of India's monthly Traffic News annexures
 * (the PDFs turned into text with `pdftotext -layout`). Pure functions, no I/O, so the
 * same code runs in tests and in scripts/airports/compile.ts.
 *
 * Annexure II (aircraft movements) and III (passengers) each have three parts:
 * A international, B domestic, C total. Every part lists airports under AAI's own groups
 * (AAI international, PPP, JV, state government or private, customs, domestic) and ends
 * with a Grand Total, which we use to check that no airport row was missed.
 * Annexure VI gives the same month by state or union territory.
 */

export type TrafficGroup = 'aai-intl' | 'ppp-intl' | 'jv-intl' | 'state-pvt-intl' | 'customs' | 'aai-domestic' | 'state-pvt'

export const GROUP_LABEL: Record<TrafficGroup, string> = {
  'aai-intl': 'AAI international',
  'ppp-intl': 'PPP international (leased by AAI)',
  'jv-intl': 'Joint venture international',
  'state-pvt-intl': 'State government / private international',
  customs: 'Customs airport',
  'aai-domestic': 'AAI domestic',
  'state-pvt': 'State government / private',
}

/** Group headers as AAI prints them (English part), most specific first. */
const GROUP_HEADERS: Array<[RegExp, TrafficGroup]> = [
  [/\bPPP INTERNATIONAL\b/, 'ppp-intl'],
  [/\bJV INTERNATIONAL\b/, 'jv-intl'],
  [/\bST GOVT\/PVT INTERNATIONAL\b/, 'state-pvt-intl'],
  [/\bST GOVT\/PVT AIRPORTS\b/, 'state-pvt'],
  [/\bCUSTOM AIRPORTS\b/, 'customs'],
  [/\bDOMESTIC AIRPORTS\b/, 'aai-domestic'],
  [/\bINTERNATIONAL AIRPORTS\b/, 'aai-intl'],
]

export type Part = 'intl' | 'dom' | 'total'

/** One airport row: this month, same month a year earlier, and the financial year so far. */
export interface TrafficRow {
  sno: number
  name: string
  group: TrafficGroup
  month: number | null
  monthPrev: number | null
  ytd: number | null
  ytdPrev: number | null
}

export interface TrafficPart {
  part: Part
  rows: TrafficRow[]
  /** Group totals as printed. */
  groupTotals: Partial<Record<TrafficGroup, { month: number; monthPrev: number; ytd: number; ytdPrev: number }>>
  grandTotal: { month: number; monthPrev: number; ytd: number; ytdPrev: number }
}

const DEVANAGARI = /[\u0900-\u097F\uFFFD]|\u200C|\u200D/g

/** The English name at the end of a mixed Hindi/English label, e.g. "… DELHI (DIAL)" → "DELHI (DIAL)". */
export function englishName(label: string): string {
  const clean = label.replace(DEVANAGARI, ' ').replace(/\s+/g, ' ').trim()
  const m = clean.match(/[A-Z][A-Z0-9 .&()/,'-]*$/)
  return m ? m[0].replace(/\s+/g, ' ').replace(/\s+\)/g, ')').trim() : ''
}

function num(token: string | undefined): number | null {
  if (token === undefined || token === '-' || token === '') return null
  const n = Number(token.replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}

const NUMBER = /^-?\d[\d,]*(\.\d+)?$/
/** A change cell: a percentage, "-", or a spreadsheet error AAI sometimes prints, such as #DIV/0!. */
const PCT = /^(-?\d+(\.\d+)?%|-|#[A-Z/0!?]+)$/

/**
 * Splits a row's tail into its numbers: month, month a year earlier, change, period, period a
 * year earlier, change. AAI prints "-" for a change it does not compute and leaves an airport's
 * cells empty (only the two "-" change marks) when it has no figure.
 */
export function rowNumbers(tail: string): { month: number | null; monthPrev: number | null; ytd: number | null; ytdPrev: number | null } | null {
  const t = tail.trim().split(/\s+/).filter(Boolean)
  if (t.length === 6 && NUMBER.test(t[0]) && NUMBER.test(t[1]) && PCT.test(t[2]) && NUMBER.test(t[3]) && NUMBER.test(t[4]) && PCT.test(t[5])) {
    return { month: num(t[0]), monthPrev: num(t[1]), ytd: num(t[3]), ytdPrev: num(t[4]) }
  }
  if (t.length === 2 && t.every((x) => x === '-')) return { month: null, monthPrev: null, ytd: null, ytdPrev: null }
  return null
}

const ROW = /^\s*(\d{1,3})\s+(\S.*?)\s{2,}(\S.*)$/
const TOTAL = /\bTotal\s+(-?\d.*)$/

function partOf(line: string): Part | null {
  const m = line.match(/ANNEXURE-(?:II|III|IV)\s*([ABC])\b/)
  if (!m) return null
  return m[1] === 'A' ? 'intl' : m[1] === 'B' ? 'dom' : 'total'
}

/** Parses one Annexure II or III text into its three parts. Throws when the layout is not what we expect. */
export function parseAnnexure(text: string): TrafficPart[] {
  const parts: TrafficPart[] = []
  let current: TrafficPart | null = null
  let group: TrafficGroup | null = null
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\f/g, '')
    const p = partOf(line)
    if (p) {
      current = { part: p, rows: [], groupTotals: {}, grandTotal: { month: 0, monthPrev: 0, ytd: 0, ytdPrev: 0 } }
      parts.push(current)
      group = null
      continue
    }
    if (!current) continue
    const header = GROUP_HEADERS.find(([re]) => re.test(line) && !/\d/.test(line.replace(/\d{4}-\d{4}/g, '')))
    if (header) {
      group = header[1]
      continue
    }
    const total = line.match(TOTAL)
    if (total && !ROW.test(line)) {
      const n = rowNumbers(total[1])
      if (!n || n.month === null || n.monthPrev === null || n.ytd === null || n.ytdPrev === null) throw new Error(`Unreadable total line: ${line.trim()}`)
      const value = { month: n.month, monthPrev: n.monthPrev, ytd: n.ytd, ytdPrev: n.ytdPrev }
      if (/Grand Total/.test(line)) current.grandTotal = value
      else if (group) current.groupTotals[group] = value
      continue
    }
    const row = line.match(ROW)
    if (!row) continue
    const n = rowNumbers(row[3])
    if (!n) continue
    if (!group) throw new Error(`Airport row before any group: ${line.trim()}`)
    const name = englishName(row[2])
    if (!name) throw new Error(`No English name in row: ${line.trim()}`)
    current.rows.push({ sno: Number(row[1]), name, group, ...n })
  }
  return parts
}

/** Sums the month's figures in a part, by group and overall, to compare with AAI's printed totals. */
export function checkTotals(part: TrafficPart): string[] {
  const problems: string[] = []
  const sum = (rows: TrafficRow[], k: 'month' | 'monthPrev' | 'ytd' | 'ytdPrev') => rows.reduce((s, r) => s + (r[k] ?? 0), 0)
  const close = (a: number, b: number) => Math.abs(a - b) < 0.5
  for (const [g, t] of Object.entries(part.groupTotals) as Array<[TrafficGroup, NonNullable<TrafficPart['groupTotals'][TrafficGroup]>]>) {
    const rows = part.rows.filter((r) => r.group === g)
    for (const k of ['month', 'monthPrev', 'ytd', 'ytdPrev'] as const) {
      if (!close(sum(rows, k), t[k])) problems.push(`${part.part} ${g} ${k}: rows add up to ${sum(rows, k)}, AAI total ${t[k]}`)
    }
  }
  for (const k of ['month', 'monthPrev', 'ytd', 'ytdPrev'] as const) {
    if (!close(sum(part.rows, k), part.grandTotal[k])) problems.push(`${part.part} grand ${k}: rows add up to ${sum(part.rows, k)}, AAI total ${part.grandTotal[k]}`)
  }
  return problems
}

/** One state or union territory from Annexure VI, for the month (first table in the file). */
export interface StateRow {
  sno: number
  name: string
  movements: { intl: number; dom: number; total: number }
  passengers: { intl: number; dom: number; total: number }
}

/**
 * Parses the month table of Annexure VI. Rows carry at least six numbers (movements then
 * passengers, each international, domestic, total); freight may follow. A long state name can
 * wrap onto the lines above and below its numbers.
 */
export function parseStates(text: string): { rows: StateRow[]; total: Omit<StateRow, 'sno' | 'name'> } {
  const lines = text.split('\n').map((l) => l.replace(/\f/g, ''))
  const rows: StateRow[] = []
  let total: Omit<StateRow, 'sno' | 'name'> | null = null
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const t = line.match(/^\s*Total\s+(\S.*)$/)
    if (t) {
      const n = t[1].trim().split(/\s+/).map(Number)
      total = { movements: { intl: n[0], dom: n[1], total: n[2] }, passengers: { intl: n[3], dom: n[4], total: n[5] } }
      break // the month table ends here; the period table follows
    }
    // The name never starts with a digit; it is missing when it wraps onto the lines around.
    const m = line.match(/^\s*(\d{1,2})(?:\s+([^\d\s].*?))?\s{2,}(\d[\d\s.]*)$/)
    if (!m) continue
    const n = m[3].trim().split(/\s+/).map(Number)
    if (n.length < 6 || n.some((x) => !Number.isFinite(x))) continue
    let name = englishName(m[2] ?? '')
    if (!name) {
      name = [englishName(lines[i - 1] ?? ''), englishName(lines[i + 1] ?? '')].filter(Boolean).join(' ')
    }
    rows.push({
      sno: Number(m[1]),
      name,
      movements: { intl: n[0], dom: n[1], total: n[2] },
      passengers: { intl: n[3], dom: n[4], total: n[5] },
    })
  }
  if (!total) throw new Error('Annexure VI: no Total line found')
  return { rows, total }
}

/** Same airport across parts: AAI sometimes drops the operator in brackets, e.g. "DELHI" and "DELHI (DIAL)". */
export function sameAirport(a: string, b: string): boolean {
  const base = (s: string) => s.replace(/\s*\([^)]*\)\s*$/, '').trim()
  return a === b || base(a) === b || a === base(b)
}

/** One airport's month, combining the total, international and domestic parts of both annexures. */
export interface AirportMonth {
  name: string
  group: TrafficGroup
  passengers: { total: number | null; intl: number | null; dom: number | null; totalPrev: number | null; ytd: number | null }
  movements: { total: number | null; intl: number | null; dom: number | null }
}

function find(part: TrafficPart | undefined, row: TrafficRow): TrafficRow | undefined {
  if (!part) return undefined
  return part.rows.find((r) => r.group === row.group && r.name === row.name) ?? part.rows.find((r) => r.group === row.group && sameAirport(r.name, row.name))
}

/** Builds one record per airport from the passengers part C (AAI's full list), adding the other parts. */
export function buildAirports(passengers: TrafficPart[], movements: TrafficPart[]): AirportMonth[] {
  const pick = (parts: TrafficPart[], p: Part) => parts.find((x) => x.part === p)
  const paxTotal = pick(passengers, 'total')
  if (!paxTotal) throw new Error('Passengers annexure has no part C')
  return paxTotal.rows.map((row) => {
    const pi = find(pick(passengers, 'intl'), row)
    const pd = find(pick(passengers, 'dom'), row)
    const mt = find(pick(movements, 'total'), row)
    const mi = find(pick(movements, 'intl'), row)
    const md = find(pick(movements, 'dom'), row)
    return {
      name: row.name,
      group: row.group,
      passengers: { total: row.month, intl: pi?.month ?? null, dom: pd?.month ?? null, totalPrev: row.monthPrev, ytd: row.ytd },
      // Part C sometimes leaves out an airport that parts A or B list; its total is then their sum.
      movements: { total: mt?.month ?? (mi || md ? (mi?.month ?? 0) + (md?.month ?? 0) : null), intl: mi?.month ?? null, dom: md?.month ?? null },
    }
  })
}

/** Adds airports up by state. Airports whose state is unknown are returned separately, never guessed. */
export function totalsByState(airports: AirportMonth[], stateOf: (name: string) => string | undefined) {
  const states = new Map<string, { passengers: number; movements: number; airports: number }>()
  const unplaced: string[] = []
  for (const a of airports) {
    const s = stateOf(a.name)
    if (!s) {
      unplaced.push(a.name)
      continue
    }
    const t = states.get(s) ?? { passengers: 0, movements: 0, airports: 0 }
    t.passengers += a.passengers.total ?? 0
    t.movements += a.movements.total ?? 0
    t.airports += 1
    states.set(s, t)
  }
  return { states, unplaced }
}

/** Reads the headline sentence of the Traffic News summary: passengers in million, freight in thousand tonnes. */
export function parseSummary(text: string): { month: string; passengersMillion: number; freightThousandTonnes: number; movementsThousand: number } {
  const flat = text.replace(/\s+/g, ' ')
  const m = flat.match(/During the month of ([A-Z][a-z]+ \d{4}), all operational airports \(taken together\) handled ([\d.]+) thousand aircraft movements \(excluding General Aviation Movements\), ([\d.]+) million passengers and ([\d.]+) thousand tonnes of freight/)
  if (!m) throw new Error('Traffic News summary: headline sentence not found')
  return { month: m[1], movementsThousand: Number(m[2]), passengersMillion: Number(m[3]), freightThousandTonnes: Number(m[4]) }
}
