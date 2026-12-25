import { useState } from 'react'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META } from '../data/types'
import { SQUARE_SIZE, tripCardSvg } from '../lib/card'
import { formatHours, hasTimeComparison, hoursSaved, isTimeEstimate, savesLabel } from '../lib/filters'
import { shareTargets, SITE_URL } from '../lib/share'
import { shareImage, shareLink } from '../lib/shareImage'
import { checkTrip, formatTripShareText, POPULAR_TRIPS, TRIP_PLACES } from '../lib/trip'
import { CategoryIcon } from './CategoryIcon'

interface TripCheckerProps {
  fromId: string
  toId: string
  onChange: (fromId: string, toId: string) => void
  onSelectProject: (id: string) => void
  onClose: () => void
}

export function TripChecker({
  fromId,
  toId,
  onChange,
  onSelectProject,
  onClose,
}: TripCheckerProps) {
  const [status, setStatus] = useState<string | null>(null)
  const result = checkTrip(PROJECTS, fromId, toId)

  async function shareResult() {
    if (!result) return
    const text = formatTripShareText(result)
    const out = await shareLink(`${result.from.name} → ${result.to.name}`, text, SITE_URL)
    if (out === 'copied') {
      setStatus('Summary copied')
      window.setTimeout(() => setStatus(null), 2000)
    }
  }

  async function shareCard() {
    if (!result) return
    const text = formatTripShareText(result)
    try {
      const out = await shareImage(
        tripCardSvg(result.from.name, result.to.name, result.matches, PROJECTS, SQUARE_SIZE),
        SQUARE_SIZE,
        `bharatbuild-trip-${result.from.id}-${result.to.id}.png`,
        text,
      )
      if (out === 'downloaded') {
        setStatus('Card saved')
        window.setTimeout(() => setStatus(null), 2000)
      }
    } catch {
      setStatus('Card not available')
      window.setTimeout(() => setStatus(null), 2000)
    }
  }

  const targets = result ? shareTargets(formatTripShareText(result)) : null

  return (
    <aside className="city-rail trip-panel" aria-label="From to trip checker">
      <div className="detail-handle" />
      <div className="rail-head">
        <div>
          <p className="eyebrow" style={{ color: 'var(--cyan)' }}>
            Trip Checker
          </p>
          <h2>From → To</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close trip checker">
          ×
        </button>
      </div>

      <div className="trip-inputs">
        <label>
          <span>From</span>
          <select
            aria-label="Origin city"
            value={fromId}
            onChange={(e) => onChange(e.target.value, toId)}
          >
            {TRIP_PLACES.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="icon-btn trip-swap"
          aria-label="Swap origin and destination"
          onClick={() => onChange(toId, fromId)}
        >
          ⇄
        </button>
        <label>
          <span>To</span>
          <select
            aria-label="Destination city"
            value={toId}
            onChange={(e) => onChange(fromId, e.target.value)}
          >
            {TRIP_PLACES.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="trip-presets" role="group" aria-label="Popular trips">
        {POPULAR_TRIPS.map((preset) => {
          const active = preset.fromId === fromId && preset.toId === toId
          return (
            <button
              key={preset.label}
              type="button"
              className={active ? 'pill active' : 'pill'}
              aria-pressed={active}
              onClick={() => onChange(preset.fromId, preset.toId)}
            >
              {preset.label}
            </button>
          )
        })}
      </div>

      {!result ? (
        <p className="empty">Pick two different cities to check which corridors cut your trip.</p>
      ) : result.matches.length === 0 ? (
        <p className="empty">
          No direct flagship corridor connects {result.from.name} and {result.to.name} in the current dataset. Try one of the popular corridors above.
        </p>
      ) : (
        <>
          {result.bestTimeSaver && result.maxHoursSaved > 0 && (
            <div className="trip-hero">
              <span>Fastest cut on this route</span>
              <strong>
                Saves up to {isTimeEstimate(result.bestTimeSaver) ? '~' : ''}
                {formatHours(result.maxHoursSaved)}
                {isTimeEstimate(result.bestTimeSaver) ? ' (est.)' : ''}
              </strong>
              <small>
                via {result.bestTimeSaver.shortName} (
                {formatHours(result.bestTimeSaver.travelTimeBeforeHours ?? 0)} →{' '}
                {formatHours(result.bestTimeSaver.travelTimeAfterHours ?? 0)})
              </small>
            </div>
          )}

          <div className="share-row city-share">
            <button type="button" className="primary-btn" onClick={shareCard}>
              {status === 'Card saved' || status === 'Card not available' ? status : 'Share trip card'}
            </button>
            <button type="button" className="ghost-btn" onClick={shareResult}>
              {status === 'Summary copied' ? 'Copied' : 'Copy'}
            </button>
            {targets && (
              <a className="ghost-btn" href={targets.whatsapp} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            )}
          </div>

          <ul>
            {result.matches.map((project) => {
              const color = CATEGORY_META[project.category].color
              const hasTime = hasTimeComparison(project)
              const saved = hoursSaved(project)
              return (
                <li key={project.id}>
                  <button type="button" onClick={() => onSelectProject(project.id)}>
                    <strong>
                      <CategoryIcon category={project.category} color={color} size={14} />
                      {project.shortName}
                    </strong>
                    <span>
                      {hasTime && saved > 0
                        ? `${formatHours(project.travelTimeBeforeHours ?? 0)} → ${formatHours(project.travelTimeAfterHours ?? 0)} · ${savesLabel(project)} · ${project.status}`
                        : `${project.status} · ${project.expectedOpening}`}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </aside>
  )
}
