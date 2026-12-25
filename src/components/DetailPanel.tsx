import { useState } from 'react'
import { CATEGORY_META, type Project } from '../data/types'
import { formatHours, hoursSaved } from '../lib/filters'
import { formatShareText, shareTargets } from '../lib/share'

interface DetailPanelProps {
  project: Project
  onClose: () => void
}

export function DetailPanel({ project, onClose }: DetailPanelProps) {
  const [copied, setCopied] = useState(false)
  const saved = hoursSaved(project)
  const maxHours = Math.max(project.travelTimeBeforeHours, 0.1)
  const afterWidth = Math.max(8, (project.travelTimeAfterHours / maxHours) * 100)
  const color = CATEGORY_META[project.category].color
  const targets = shareTargets(project)

  async function share() {
    const text = formatShareText(project)
    try {
      if (navigator.share) {
        await navigator.share({ title: project.name, text })
        return
      }
    } catch {
      // Fall through to clipboard when the share sheet is dismissed or unavailable.
    }
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  async function copy() {
    await navigator.clipboard.writeText(formatShareText(project))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <aside className="detail-panel" aria-live="polite">
      <div className="detail-handle" />
      <header className="detail-head">
        <div>
          <p className="eyebrow" style={{ color }}>
            {CATEGORY_META[project.category].label}
            {project.plannedTag ? ` · ${project.plannedTag}` : ''}
          </p>
          <h2>{project.name}</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close details">
          ×
        </button>
      </header>

      <div className="badge-row">
        <span className={`status-badge status-${project.status.replace(/\s+/g, '-').toLowerCase()}`}>
          {project.status}
        </span>
        <span className="muted">{project.sourceAgency}</span>
      </div>

      <section className="progress-block">
        <div className="progress-label">
          <span>Completion</span>
          <strong>
            {project.completionPct}% <em>as of {project.asOf}</em>
          </strong>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${project.completionPct}%`, background: color }}
          />
        </div>
      </section>

      <section className="time-block">
        <div className="progress-label">
          <span>Travel time cut</span>
          <strong>Saves {formatHours(saved)}</strong>
        </div>
        <div className="time-row">
          <span>Before</span>
          <div className="time-bar before">
            <i style={{ width: '100%' }} />
          </div>
          <b>{formatHours(project.travelTimeBeforeHours)}</b>
        </div>
        <div className="time-row">
          <span>After</span>
          <div className="time-bar after">
            <i style={{ width: `${afterWidth}%`, background: color }} />
          </div>
          <b>{formatHours(project.travelTimeAfterHours)}</b>
        </div>
        <p className="time-caption">
          {project.travelTimeBefore}
          <br />
          {project.travelTimeAfter}
        </p>
      </section>

      <div className="share-row">
        <button type="button" className="primary-btn" onClick={share}>
          {copied ? 'Copied summary' : 'Share project'}
        </button>
        <a className="ghost-btn" href={targets.x} target="_blank" rel="noreferrer">
          Share on X
        </a>
        <a className="ghost-btn" href={targets.whatsapp} target="_blank" rel="noreferrer">
          WhatsApp
        </a>
        <button type="button" className="ghost-btn" onClick={copy}>
          Copy
        </button>
      </div>

      <dl className="meta-grid">
        <div>
          <dt>Opens</dt>
          <dd>{project.expectedOpening}</dd>
        </div>
        <div>
          <dt>{project.lengthKm ? 'Length' : 'Capacity'}</dt>
          <dd>{project.lengthKm ? `${project.lengthKm} km` : project.capacity}</dd>
        </div>
        <div>
          <dt>Cost</dt>
          <dd>₹{project.estimatedCostCrore.toLocaleString('en-IN')} cr</dd>
        </div>
        <div>
          <dt>States</dt>
          <dd>{project.states.join(', ')}</dd>
        </div>
      </dl>

      <section>
        <h3>Corridor stops</h3>
        <ol className="stops">
          {project.stops.map((stop) => (
            <li key={stop}>{stop}</li>
          ))}
        </ol>
      </section>

      <ul className="highlights">
        {project.highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

    </aside>
  )
}
