import { UPCOMING_MILESTONES, type MilestoneSpec } from './countdown'
import { projectUrl } from './share'
import type { Project } from '../data/types'

/** Escapes text for an iCalendar value (RFC 5545 §3.3.11). */
export function icsEscape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Folds lines longer than 75 octets, as calendar apps expect (RFC 5545 §3.1). */
export function foldLine(line: string): string {
  const bytes = new TextEncoder().encode(line)
  if (bytes.length <= 75) return line
  const parts: string[] = []
  let current = ''
  let size = 0
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length
    if (size + n > (parts.length ? 74 : 75)) {
      parts.push(current)
      current = ''
      size = 0
    }
    current += ch
    size += n
  }
  parts.push(current)
  return parts.join('\r\n ')
}

function dateValue(iso: string): string {
  return iso.replace(/-/g, '')
}

function nextDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const next = new Date(Date.UTC(y, m - 1, d + 1))
  return next.toISOString().slice(0, 10)
}

function stamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

export function milestoneFor(projectId: string): MilestoneSpec | undefined {
  return UPCOMING_MILESTONES.find((m) => m.projectId === projectId)
}

export function icsPath(projectId: string): string {
  return `/ics/${projectId}.ics`
}

/**
 * An all-day reminder on the announced target date, with an alert the day before at
 * 9 AM IST. The text says plainly that it is a target, which can move.
 */
export function buildIcs(project: Project, milestone: MilestoneSpec, now: Date = new Date()): string {
  const url = projectUrl(project)
  const summary = `${project.shortName}: ${milestone.milestone} (${milestone.targetLabel})`
  const description = `${milestone.targetLabel} for ${project.name} – ${milestone.milestone}. This is an announced target, not a confirmed opening date; it can move. Check the latest status: ${url}`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bharat Build//Opening reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${project.id}-${dateValue(milestone.targetDate)}@bharatbuild-in.vercel.app`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART;VALUE=DATE:${dateValue(milestone.targetDate)}`,
    `DTEND;VALUE=DATE:${dateValue(nextDay(milestone.targetDate))}`,
    `SUMMARY:${icsEscape(summary)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    `URL:${url}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(summary)}`,
    // 9 AM IST the day before = 03:30 UTC; relative to midnight local start: -PT15H
    'TRIGGER:-PT15H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(foldLine).join('\r\n') + '\r\n'
}
