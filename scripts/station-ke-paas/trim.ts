/**
 * Trims the raw OpenStreetMap files on branch bb-data-raw into src/data/stationNearby.json.
 *
 *   mkdir ../osm-raw && for f in stations.json near.json; do git show origin/bb-data-raw:$f > ../osm-raw/$f; done
 *   node scripts/station-ke-paas/trim.ts ../osm-raw
 *
 * The output is derived from OpenStreetMap (© OpenStreetMap contributors) and is available under
 * the Open Database License (ODbL) 1.0.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { METRO_SYSTEMS } from '../../src/data/metroSystems.ts'
import { buildStationNearby, type CityCentre } from '../../src/data/stationNearbyRules.ts'

const rawDir = process.argv[2] ?? 'osm-raw'
const stations = JSON.parse(readFileSync(join(rawDir, 'stations.json'), 'utf8'))
const near = JSON.parse(readFileSync(join(rawDir, 'near.json'), 'utf8'))
const centres = new Map<string, CityCentre>()
for (const m of METRO_SYSTEMS) if (!centres.has(m.city)) centres.set(m.city, { city: m.city, cityName: m.cityName, near: m.near })
// The raw branch's commit says "Raw data fetched 2026-12-31T09:23Z".
const fetched = process.argv[3] ?? '2026-12-31'
const file = buildStationNearby(stations, near, [...centres.values()], fetched)
writeFileSync(join(process.cwd(), 'src', 'data', 'stationNearby.json'), JSON.stringify(file) + '\n')
const n = file.cities.reduce((k, c) => k + c.stations.length, 0)
const p = file.cities.reduce((k, c) => k + c.stations.reduce((j, s) => j + s.places.length, 0), 0)
console.log(`station-ke-paas: ${file.cities.length} cities, ${n} stations, ${p} place entries`)
for (const e of file.excluded) console.log(`  left out: ${e.count} · ${e.reason}`)
for (const c of file.cities) console.log(`  ${c.id}: ${c.stations.length} stations`)
