// Downloads India Post's "All India Pincode Directory" from data.gov.in (GODL-India licence)
// and saves one approximate location per pin code in src/data/pincodes.json.
//
// Run by .github/workflows/pincode-fetch.yml with the API key in the environment variable
// DATA_GOV_IN_API_KEY (a GitHub Actions secret). The key is only ever sent to api.data.gov.in:
// it is never printed, never written to a file, and the saved file holds none of it.
import { writeFileSync } from 'node:fs'

const RESOURCE = '5c2f62fe-5afa-4119-a499-fec9d604d5bd'
const SOURCE_PAGE = 'https://www.data.gov.in/resource/all-india-pincode-directory-till-last-month'
const KEY = process.env.DATA_GOV_IN_API_KEY
if (!KEY) {
  console.error('DATA_GOV_IN_API_KEY is not set.')
  process.exit(1)
}
const LIMIT = Number(process.env.PAGE_SIZE || 1000)
const OUT = process.env.OUT || 'src/data/pincodes.json'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function page(offset) {
  const url = new URL(`https://api.data.gov.in/resource/${RESOURCE}`)
  url.searchParams.set('format', 'json')
  url.searchParams.set('limit', String(LIMIT))
  url.searchParams.set('offset', String(offset))
  url.searchParams.set('api-key', KEY)
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' } })
      if (r.ok) return await r.json()
      console.log(`offset ${offset}: HTTP ${r.status}, try ${attempt}`)
    } catch (e) {
      console.log(`offset ${offset}: ${e.name}, try ${attempt}`)
    }
    await sleep(2000 * attempt)
  }
  throw new Error(`Gave up at offset ${offset}`)
}

const title = (s) =>
  String(s || '')
    .trim()
    .toLowerCase()
    .replace(/(^|[\s(/-])([a-z])/g, (_, a, b) => a + b.toUpperCase())
    .replace(/\bAnd\b/g, 'and')

const inIndia = (lat, lon) => lat >= 6 && lat <= 37.6 && lon >= 68 && lon <= 97.6
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const km = (a, b) => {
  const r = (d) => (d * Math.PI) / 180
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
}

const first = await page(0)
const total = Number(first.total)
console.log(`Rows in the dataset: ${total}. Rows per call: ${first.records.length}.`)
if (!total || !first.records.length) throw new Error('The API returned no rows.')
const updated = first.updated_date || null

const byPin = new Map()
let rows = 0
function add(records) {
  for (const r of records) {
    rows++
    const pin = String(r.pincode || '').replace(/\.0$/, '')
    if (!/^[1-9]\d{5}$/.test(pin)) continue
    let p = byPin.get(pin)
    if (!p) byPin.set(pin, (p = { offices: 0, districts: new Map(), states: new Map(), pts: [] }))
    p.offices++
    const d = title(r.district)
    const s = title(r.statename)
    if (d) p.districts.set(d, (p.districts.get(d) || 0) + 1)
    if (s) p.states.set(s, (p.states.get(s) || 0) + 1)
    const lat = Number(r.latitude)
    const lon = Number(r.longitude)
    if (Number.isFinite(lat) && Number.isFinite(lon) && inIndia(lat, lon)) p.pts.push([lat, lon])
  }
}
add(first.records)
const step = first.records.length
for (let offset = step; offset < total; offset += step) {
  const j = await page(offset)
  if (!j.records?.length) throw new Error(`No rows at offset ${offset}`)
  add(j.records)
  if ((offset / step) % 20 === 0) console.log(`${offset} of ${total}`)
  await sleep(150)
}

const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
let noLocation = 0
let droppedPoints = 0
const pins = []
for (const [pin, p] of [...byPin.entries()].sort()) {
  let loc = null
  if (p.pts.length) {
    const mid = [median(p.pts.map((x) => x[0])), median(p.pts.map((x) => x[1]))]
    const near = p.pts.filter((x) => km(x, mid) <= 40)
    droppedPoints += p.pts.length - near.length
    // Offices spread so widely that none sits near their median: no single location to give.
    if (near.length) {
      const lat = near.reduce((n, x) => n + x[0], 0) / near.length
      const lon = near.reduce((n, x) => n + x[1], 0) / near.length
      loc = [Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4, near.length]
    }
  }
  if (!loc) noLocation++
  pins.push([pin, loc ? loc[0] : null, loc ? loc[1] : null, top(p.districts), top(p.states), p.offices, loc ? loc[2] : 0])
}

const out = {
  source: 'India Post, Department of Posts: All India Pincode Directory, via data.gov.in',
  sourceUrl: SOURCE_PAGE,
  licence: 'Government Open Data License - India (GODL-India)',
  licenceUrl: 'https://www.data.gov.in/Godl',
  datasetUpdated: updated,
  fetched: new Date().toISOString().slice(0, 10),
  rowsRead: rows,
  rowsInDataset: total,
  pinCodes: pins.length,
  pinCodesWithoutLocation: noLocation,
  pointsDroppedOver40KmFromMedian: droppedPoints,
  fields: ['pin', 'lat', 'lon', 'district', 'state', 'postOffices', 'officesWithLocation'],
  pins,
}
if (rows < total) throw new Error(`Read ${rows} of ${total} rows; not saving a partial file.`)
writeFileSync(OUT, JSON.stringify(out))
console.log(`Saved ${pins.length} pin codes (${noLocation} without a location) from ${rows} rows.`)
