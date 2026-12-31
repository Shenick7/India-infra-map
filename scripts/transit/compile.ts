/**
 * Compiles the official GTFS files on the transit-raw branch into src/data/transit/<feed>.json.
 *
 *   git fetch origin transit-raw && git worktree add ../transit-raw transit-raw   (or any checkout)
 *   node scripts/transit/compile.ts ../transit-raw
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { TRANSIT_FEEDS } from '../../src/data/transitSources.ts'
import type { FeedSourceInfo } from '../../src/data/transitTypes.ts'
import { compileFeed } from './gtfs.ts'
import { readGtfsTexts } from './zip.ts'

const rawDir = process.argv[2] ?? 'transit-raw'
const outDir = join(process.cwd(), 'src', 'data', 'transit')
const manifest = JSON.parse(readFileSync(join(rawDir, 'manifest.json'), 'utf8')) as {
  results: (FeedSourceInfo & { id: string; ok: boolean })[]
}
mkdirSync(outDir, { recursive: true })
for (const f of readdirSync(outDir)) if (f.endsWith('.json')) rmSync(join(outDir, f))

const compiledAt = new Date().toISOString()
for (const source of TRANSIT_FEEDS) {
  const entry = manifest.results.find((r) => r.id === source.id)
  const zip = join(rawDir, `${source.id}.zip`)
  if (!entry?.ok || !existsSync(zip)) {
    console.log(`skip ${source.id}: no official file yet`)
    continue
  }
  const { id: _id, ok: _ok, ...info } = entry
  const feed = compileFeed({ id: source.id, texts: readGtfsTexts(readFileSync(zip)), source: info, compiledAt })
  const json = JSON.stringify(feed)
  writeFileSync(join(outDir, `${source.id}.json`), `${json}\n`)
  console.log(
    `ok   ${source.id}: ${feed.routes.length} routes, ${feed.stops.length} stops, ${feed.routes.reduce(
      (n, r) => n + r.patterns.reduce((m, p) => m + p.trips.length, 0),
      0,
    )} trips, valid ${feed.validity.start} to ${feed.validity.end}, ${(json.length / 1024).toFixed(0)} KB`,
  )
}
