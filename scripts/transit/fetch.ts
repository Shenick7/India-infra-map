/**
 * Downloads each official transit feed listed in src/data/transitSources.ts and writes the
 * untouched files plus a manifest (where each came from, when, its size and SHA-256) to a
 * folder. Runs in the "Fetch official transit data" GitHub workflow, which stores the result on
 * the transit-raw branch. Nothing here changes the data.
 *
 *   node scripts/transit/fetch.ts <out-dir>
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { TRANSIT_FEEDS, type TransitFeedSource } from '../../src/data/transitSources.ts'
import { REQUIRED_GTFS_FILES, isZip, listZip } from './zip.ts'

const UA = 'BharatBuild-transit-fetch/1.0 (+https://github.com/Shenick7/India-infra-map)'

export interface FetchResult {
  id: string
  ok: boolean
  error?: string
  requestedUrl?: string
  finalUrl?: string
  resource?: { name?: string; created?: string; lastModified?: string; description?: string }
  fetchedAt: string
  httpLastModified?: string
  bytes?: number
  sha256?: string
  files?: { name: string; size: number }[]
  /** Set when the newest attempt failed and the previous good file was kept. */
  lastAttempt?: { at: string; error: string }
}

interface CkanResource {
  url: string
  name?: string
  format?: string
  created?: string
  last_modified?: string
  description?: string
}

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(180_000) })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return res
}

async function resolveCkan(base: string, dataset: string): Promise<{ url: string; resource: FetchResult['resource'] }> {
  const res = await get(`${base}/api/3/action/package_show?id=${encodeURIComponent(dataset)}`)
  const body = (await res.json()) as { success: boolean; result?: { resources?: CkanResource[] } }
  const resources = (body.result?.resources ?? []).filter(
    (r) => (r.format ?? '').toLowerCase() === 'zip' || /\.zip($|\?)/i.test(r.url),
  )
  if (resources.length === 0) throw new Error(`No zip resource in dataset ${dataset}`)
  const stamp = (r: CkanResource) => r.last_modified ?? r.created ?? ''
  resources.sort((a, b) => stamp(b).localeCompare(stamp(a)))
  const pick = resources[0]
  return {
    url: pick.url,
    resource: { name: pick.name, created: pick.created, lastModified: pick.last_modified, description: pick.description },
  }
}

async function fetchOne(source: TransitFeedSource, outDir: string): Promise<FetchResult> {
  const fetchedAt = new Date().toISOString()
  try {
    let url: string
    let resource: FetchResult['resource']
    if (source.fetch.kind === 'url') url = source.fetch.url
    else ({ url, resource } = await resolveCkan(source.fetch.base, source.fetch.dataset))
    const res = await get(url)
    const buf = Buffer.from(await res.arrayBuffer())
    if (!isZip(buf)) throw new Error(`Downloaded file is not a zip (${buf.length} bytes, starts ${JSON.stringify(buf.subarray(0, 16).toString('latin1'))})`)
    const entries = listZip(buf)
    const names = new Set(entries.map((e) => e.base.toLowerCase()))
    const missing = REQUIRED_GTFS_FILES.filter((f) => !names.has(f))
    if (missing.length) throw new Error(`Not a complete GTFS feed, missing ${missing.join(', ')}`)
    writeFileSync(join(outDir, `${source.id}.zip`), buf)
    return {
      id: source.id,
      ok: true,
      requestedUrl: url,
      finalUrl: res.url,
      resource,
      fetchedAt,
      httpLastModified: res.headers.get('last-modified') ?? undefined,
      bytes: buf.length,
      sha256: createHash('sha256').update(buf).digest('hex'),
      files: entries.map((e) => ({ name: e.base, size: e.size })),
    }
  } catch (err) {
    const cause = err instanceof Error && err.cause instanceof Error ? ` (${err.cause.message})` : ''
    return { id: source.id, ok: false, error: (err instanceof Error ? err.message : String(err)) + cause, fetchedAt }
  }
}

async function main() {
  const outDir = process.argv[2] ?? 'transit-raw'
  mkdirSync(outDir, { recursive: true })
  const manifestPath = join(outDir, 'manifest.json')
  const previous = new Map<string, FetchResult>()
  if (existsSync(manifestPath)) {
    for (const r of (JSON.parse(readFileSync(manifestPath, 'utf8')) as { results: FetchResult[] }).results) previous.set(r.id, r)
  }
  const results: FetchResult[] = []
  for (const source of TRANSIT_FEEDS) {
    const result = await fetchOne(source, outDir)
    console.log(result.ok ? `ok   ${source.id} ${result.bytes} bytes` : `FAIL ${source.id}: ${result.error}`)
    const before = previous.get(source.id)
    // A failed attempt never replaces a file that was fetched before: keep it and note the failure.
    if (!result.ok && before?.ok && existsSync(join(outDir, `${source.id}.zip`))) {
      results.push({ ...before, lastAttempt: { at: result.fetchedAt, error: result.error ?? 'unknown error' } })
    } else results.push(result)
  }
  writeFileSync(manifestPath, `${JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2)}\n`)
}

await main()
