/**
 * Minimal zip reader for GTFS files (stored or deflated entries, no zip64), so the transit
 * scripts need no extra packages.
 */
import { inflateRawSync } from 'node:zlib'

export interface ZipEntry {
  name: string
  /** File name without any folder, as GTFS feeds are sometimes zipped inside a folder. */
  base: string
  size: number
  compressedSize: number
  method: number
  offset: number
}

export function isZip(buf: Uint8Array): boolean {
  return buf.length > 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04
}

export function listZip(buf: Buffer): ZipEntry[] {
  // End of central directory record: signature 0x06054b50, searched from the end.
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('Not a zip file: end of central directory not found')
  const count = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  const entries: ZipEntry[] = []
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Corrupt zip central directory')
    const method = buf.readUInt16LE(p + 10)
    const compressedSize = buf.readUInt32LE(p + 20)
    const size = buf.readUInt32LE(p + 24)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const offset = buf.readUInt32LE(p + 42)
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8')
    if (!name.endsWith('/') && !name.startsWith('__MACOSX/')) {
      entries.push({ name, base: name.split('/').pop() ?? name, size, compressedSize, method, offset })
    }
    p += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

export function readEntry(buf: Buffer, entry: ZipEntry): Buffer {
  const p = entry.offset
  if (buf.readUInt32LE(p) !== 0x04034b50) throw new Error(`Corrupt local header for ${entry.name}`)
  const start = p + 30 + buf.readUInt16LE(p + 26) + buf.readUInt16LE(p + 28)
  const data = buf.subarray(start, start + entry.compressedSize)
  if (entry.method === 0) return Buffer.from(data)
  if (entry.method === 8) return inflateRawSync(data)
  throw new Error(`Unsupported zip compression method ${entry.method} for ${entry.name}`)
}

/** Reads every .txt file of a GTFS zip, keyed by base name (stops.txt, routes.txt, ...). */
export function readGtfsTexts(buf: Buffer): Map<string, string> {
  const out = new Map<string, string>()
  for (const entry of listZip(buf)) {
    if (!entry.base.toLowerCase().endsWith('.txt')) continue
    out.set(entry.base.toLowerCase(), readEntry(buf, entry).toString('utf8'))
  }
  return out
}

export const REQUIRED_GTFS_FILES = ['agency.txt', 'stops.txt', 'routes.txt', 'trips.txt', 'stop_times.txt']
