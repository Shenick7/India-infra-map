import { useEffect, useState } from 'react'
import { PROJECTS } from '../data/projects'
import { OG_SIZE, yearCardSvg } from '../lib/card'
import { summarizeYear, TIMELINE_MAX, TIMELINE_MIN } from '../lib/timeline'
import { shareTargets, yearShareText } from '../lib/share'
import { shareImage } from '../lib/shareImage'

interface TimeMachineProps {
  year: number | null
  onChange: (year: number | null) => void
}

export function TimeMachine({ year, onChange }: TimeMachineProps) {
  const [playing, setPlaying] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)

  useEffect(() => {
    if (!playing || year === null) return
    const timer = window.setTimeout(() => {
      if (year >= TIMELINE_MAX) setPlaying(false)
      else onChange(year + 1)
    }, 1100)
    return () => window.clearTimeout(timer)
  }, [playing, year, onChange])

  if (year === null) {
    return (
      <button type="button" className="time-launch" onClick={() => onChange(TIMELINE_MIN)}>
        <span aria-hidden="true">◷</span> Time machine
      </button>
    )
  }

  const summary = summarizeYear(PROJECTS, year)

  async function shareFrame() {
    if (year === null) return
    try {
      const result = await shareImage(
        yearCardSvg(year, PROJECTS, OG_SIZE),
        OG_SIZE,
        `india-by-${year}.png`,
        yearShareText(year, PROJECTS),
      )
      if (result === 'downloaded') {
        setSaved('Saved')
        window.setTimeout(() => setSaved(null), 2000)
      }
    } catch {
      setSaved('Not available')
      window.setTimeout(() => setSaved(null), 2000)
    }
  }

  return (
    <section className="time-panel" aria-label="Time machine">
      <div className="time-top">
        <strong>
          India by {year}
          {year === TIMELINE_MIN ? ' (now)' : ''}
        </strong>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close time machine"
          onClick={() => {
            setPlaying(false)
            onChange(null)
          }}
        >
          ×
        </button>
      </div>
      <p className="time-stats">
        <span className="open">{summary.open} fully open</span>
        <span className="partial">{summary.partial} partly open</span>
        <span>{summary.coming} coming</span>
      </p>
      <div className="time-controls">
        <button
          type="button"
          className="icon-btn play"
          aria-label={playing ? 'Pause' : 'Play years'}
          onClick={() => {
            if (!playing && year >= TIMELINE_MAX) onChange(TIMELINE_MIN)
            setPlaying((p) => !p)
          }}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <input
          type="range"
          min={TIMELINE_MIN}
          max={TIMELINE_MAX}
          step={1}
          value={year}
          aria-label="Year"
          aria-valuetext={`By ${year}`}
          onChange={(event) => {
            setPlaying(false)
            onChange(Number(event.target.value))
          }}
        />
      </div>
      <div className="time-ticks" aria-hidden="true">
        {Array.from({ length: TIMELINE_MAX - TIMELINE_MIN + 1 }, (_, i) => (
          <span key={i}>{TIMELINE_MIN + i}</span>
        ))}
      </div>
      {summary.newlyOpen.length > 0 && year > TIMELINE_MIN && (
        <p className="time-new">New in {year}: {summary.newlyOpen.map((p) => p.shortName).join(', ')}</p>
      )}
      <div className="share-row">
        <button type="button" className="primary-btn" onClick={shareFrame}>
          {saved ?? 'Share this year'}
        </button>
        <a className="ghost-btn" href={shareTargets(yearShareText(year, PROJECTS)).whatsapp} target="_blank" rel="noreferrer">
          WhatsApp
        </a>
      </div>
      <p className="time-note">Based on announced target years; dates can move.</p>
    </section>
  )
}
