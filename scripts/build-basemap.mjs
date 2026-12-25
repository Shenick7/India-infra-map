/**
 * One-off: builds public/geo/south-asia.json from Natural Earth's 1:10m countries,
 * India point of view (ne_10m_admin_0_countries_ind.geojson, public domain), so the
 * map draws India's borders as the Survey of India shows them.
 *
 *   node scripts/build-basemap.mjs path/to/ne_10m_admin_0_countries_ind.geojson
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const [, , input] = process.argv
if (!input) throw new Error('Pass the Natural Earth file path')
const BOX = [55, -2, 105, 42] // west, south, east, north
const TOLERANCE = 0.012 // degrees, about 1.3 km, for India
const TOLERANCE_OTHERS = 0.03 // neighbours only need a rough shape

function perpDist(p, a, b) {
  const [x, y] = p
  const [x1, y1] = a
  const [x2, y2] = b
  const dx = x2 - x1
  const dy = y2 - y1
  if (dx === 0 && dy === 0) return Math.hypot(x - x1, y - y1)
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))
}

function simplify(points, tol) {
  if (points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [s, e] = stack.pop()
    let max = 0
    let idx = -1
    for (let i = s + 1; i < e; i++) {
      const d = perpDist(points[i], points[s], points[e])
      if (d > max) {
        max = d
        idx = i
      }
    }
    if (max > tol && idx > 0) {
      keep[idx] = 1
      stack.push([s, idx], [idx, e])
    }
  }
  return points.filter((_, i) => keep[i])
}

const round = (n) => Math.round(n * 1000) / 1000
function ringBox(ring) {
  let [w, s, e, n] = [180, 90, -180, -90]
  for (const [x, y] of ring) {
    w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y)
  }
  return [w, s, e, n]
}
const overlaps = (b) => b[0] <= BOX[2] && b[2] >= BOX[0] && b[1] <= BOX[3] && b[3] >= BOX[1]

const src = JSON.parse(readFileSync(input, 'utf8'))
const features = []
for (const f of src.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  const out = []
  const tol = f.properties.ADM0_A3 === 'IND' ? TOLERANCE : TOLERANCE_OTHERS
  for (const poly of polys) {
    if (!overlaps(ringBox(poly[0]))) continue
    const rings = poly
      .map((ring) => simplify(ring, tol).map(([x, y]) => [round(x), round(y)]))
      .filter((ring) => ring.length >= 4)
    if (rings.length) out.push(rings)
  }
  if (!out.length) continue
  features.push({
    type: 'Feature',
    properties: { name: f.properties.NAME, india: f.properties.ADM0_A3 === 'IND' },
    geometry: { type: 'MultiPolygon', coordinates: out },
  })
}
mkdirSync('public/geo', { recursive: true })
const json = JSON.stringify({ type: 'FeatureCollection', features })
writeFileSync('public/geo/south-asia.json', json)
console.log(`south-asia.json: ${features.length} countries, ${(json.length / 1024).toFixed(0)} KB`)
