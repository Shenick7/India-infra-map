import { useEffect, useMemo, useState } from 'react'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META } from '../data/types'
import { OG_SIZE, yearCardSvg } from '../lib/card'
import { formatCountdown, getUpcomingCountdowns } from '../lib/countdown'
import { shareTargets, yearShareText } from '../lib/share'
import { shareImage } from '../lib/shareImage'
import { currentYearInIst, summarizeYear, TIMELINE_MAX, TIMELINE_MIN } from '../lib/timeline'

interface TimeMachineProps {
  year: number | null
  onChange: (year: number | null) => void
  onSelectProject: (id: string) => void
}

export function TimeMachine({ year, onChange, onSelectProject }: TimeMachineProps) {
  const [playing, setPlaying] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)
  const [today] = useState(() => new Date())
  const currentYear = Math.min(TIMELINE_MAX, Math.max(TIMELINE_MIN, currentYearInIst(today)))
  const countdowns = useMemo(() => getUpcomingCountdowns(PROJECTS, today, 4), [today])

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
      <button type="button" className="time-launch" onClick={() => onChange(currentYear)}>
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
    <section className="time-panel" aria-label="Time machine and opening countdown">
      <div className="time-top">
        <strong>
          India by {year}
          {year === currentYear ? ' (now)' : ''}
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
            if (!playing && year >= TIMELINE_MAX) onChange(currentYear)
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
      {countdowns.length > 0 && (
        <div className="countdown-box" aria-label="Opening soon targets">
          <p className="countdown-title">Opening next (announced targets)</p>
          <ul className="countdown-list">
            {countdowns.map((item) => (
              <li key={item.projectId}>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false)
                    onChange(null)
                    onSelectProject(item.projectId)
                  }}
                >
                  <span>
                    <i
                      className="dot"
                      style={{ background: CATEGORY_META[item.project.category].color }}
                      aria-hidden="true"
                    />
                    {item.project.shortName}
                    <em> · {item.targetLabel}</em>
                  </span>
                  <b>{formatCountdown(item.daysUntil)}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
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
