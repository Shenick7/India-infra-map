import { useState } from 'react'
import { CategoryIcon } from './CategoryIcon'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, type Project } from '../data/types'
import { projectCardSvg, SQUARE_SIZE } from '../lib/card'
import { formatHours, hasTimeComparison, hoursSaved } from '../lib/filters'
import { formatShareText, projectUrl, shareTargets } from '../lib/share'
import { shareImage, shareLink } from '../lib/shareImage'
import { REPO_URL, splitTime } from '../lib/text'
import { delayLabel, promiseFor } from '../lib/promises'
import { icsPath, milestoneFor } from '../lib/ics'

interface DetailPanelProps {
  project: Project
  onClose: () => void
}

export function DetailPanel({ project, onClose }: DetailPanelProps) {
  const [status, setStatus] = useState<string | null>(null)
  const color = CATEGORY_META[project.category].color
  const text = formatShareText(project)
  const targets = shareTargets(text)
  const timed = hasTimeComparison(project)
  const before = project.travelTimeBeforeHours ?? 0
  const after = project.travelTimeAfterHours ?? 0
  const afterWidth = timed ? Math.max(8, (after / Math.max(before, 0.1)) * 100) : 0
  const { route, note } = splitTime(project.travelTimeBefore)
  const promise = promiseFor(project.id)
  const milestone = project.status !== 'Operational' ? milestoneFor(project.id) : undefined

  function flash(message: string) {
    setStatus(message)
    window.setTimeout(() => setStatus(null), 2000)
  }

  async function share() {
    const result = await shareLink(project.name, text, projectUrl(project))
    if (result === 'copied') flash('Link copied')
  }

  async function card() {
    try {
      const result = await shareImage(
        projectCardSvg(project, PROJECTS, SQUARE_SIZE),
        SQUARE_SIZE,
        `bharatbuild-${project.id}.png`,
        text,
      )
      if (result === 'downloaded') flash('Card saved')
    } catch {
      flash('Card not available')
    }
  }

  const correction = `${REPO_URL}/issues/new?title=${encodeURIComponent(
    `Correction: ${project.name}`,
  )}&body=${encodeURIComponent(`What should change, and the official source:\n\n${projectUrl(project)}`)}`

  return (
    <aside className="detail-panel" aria-label={project.name}>
      <div className="detail-handle" aria-hidden="true" />
      <header className="detail-head">
        <div>
          <p className="eyebrow" style={{ color }}>
            <CategoryIcon category={project.category} color={color} size={13} /> 
            {CATEGORY_META[project.category].label}
            {project.plannedTag && project.status !== 'Planned' ? ` · ${project.plannedTag}` : ''}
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
          {project.plannedTag && project.status === 'Planned' ? ' · DPR stage' : ''}
        </span>
        <span className="muted">{project.sourceAgency}</span>
      </div>

      {project.completionPct !== null ? (
        <section className="progress-block">
          <div className="progress-label">
            <span>Completion</span>
            <strong>{project.completionPct}%</strong>
          </div>
          <div className="progress-track">
            <div
              key={project.id}
              className="progress-fill grow"
              style={{ width: `${project.completionPct}%`, background: color }}
            />
          </div>
        </section>
      ) : (
        <p className="no-figure">No official completion percentage is published for this project.</p>
      )}

      {timed && (
        <section className="time-block">
          <div className="progress-label">
            <span>Travel time cut</span>
            <strong style={{ color }}>Saves {formatHours(hoursSaved(project))}</strong>
          </div>
          <div className="time-row">
            <span>Today</span>
            <div className="time-bar before">
              <i style={{ width: '100%' }} />
            </div>
            <b>{formatHours(before)}</b>
          </div>
          <div className="time-row">
            <span>After</span>
            <div className="time-bar after">
              <i key={project.id} className="grow" style={{ width: `${afterWidth}%`, background: color }} />
            </div>
            <b>{formatHours(after)}</b>
          </div>
          <p className="time-caption">
            {route}
            {note ? ` · ${note}` : ''}
          </p>
        </section>
      )}

      <div className="share-row">
        <button type="button" className="primary-btn" onClick={share}>
          {status === 'Link copied' ? 'Link copied' : 'Copy link'}
        </button>
        <a className="ghost-btn" href={targets.whatsapp} target="_blank" rel="noreferrer">
          WhatsApp
        </a>
        <a className="ghost-btn" href={targets.x} target="_blank" rel="noreferrer">
          X
        </a>
        <button type="button" className="ghost-btn" onClick={card}>
          {status === 'Card saved' || status === 'Card not available' ? status : 'Image card'}
        </button>
      </div>

      {milestone && (
        <a className="remind-btn" href={icsPath(project.id)} download={`bharatbuild-${project.id}.ics`}>
          <span aria-hidden="true">🔔</span> Remind me · {milestone.targetLabel}
        </a>
      )}

      {promise && (
        <section className="promise-block" aria-label="Promised versus now">
          <div className="progress-label">
            <span>Promised vs now</span>
            <strong className="late">{delayLabel(promise)}</strong>
          </div>
          <dl className="promise-grid">
            <div>
              <dt>Promised</dt>
              <dd>
                {promise.promisedLabel}
                <small>
                  {promise.promisedBy} ·{' '}
                  <a href={promise.promisedSource.url} target="_blank" rel="noreferrer">
                    {promise.promisedSource.label}
                  </a>
                </small>
              </dd>
            </div>
            <div>
              <dt>{promise.nowKind === 'opened' ? 'Opened' : 'Now'}</dt>
              <dd>
                {promise.nowLabel}
                <small>
                  <a href={promise.nowSource.url} target="_blank" rel="noreferrer">
                    {promise.nowSource.label}
                  </a>
                </small>
              </dd>
            </div>
          </dl>
          {promise.scopeNote && <p className="muted">{promise.scopeNote}</p>}
        </section>
      )}

      <dl className="meta-grid">
        <div>
          <dt>Opens</dt>
          <dd>{project.expectedOpening}</dd>
        </div>
        <div>
          <dt>{project.lengthKm !== undefined ? 'Length' : 'Size'}</dt>
          <dd>
            {project.lengthKm !== undefined
              ? `${project.lengthKm} km`
              : (project.capacity ?? 'Not publicly verified')}
          </dd>
        </div>
        <div>
          <dt>Cost (latest known)</dt>
          <dd>
            {project.estimatedCostCrore !== null
              ? `₹${project.estimatedCostCrore.toLocaleString('en-IN')} cr`
              : 'Not publicly verified'}
          </dd>
        </div>
        <div>
          <dt>Original target / budget</dt>
          <dd>Not publicly verified</dd>
        </div>
        <div>
          <dt>Last verified</dt>
          <dd>{project.asOf}</dd>
        </div>
        <div>
          <dt>States</dt>
          <dd>{project.states.join(', ')}</dd>
        </div>
      </dl>

      <section className="timeline-block">
        <h3>Timeline</h3>
        <ol className="project-timeline">
          <li>
            <span className="tl-dot" aria-hidden="true" />
            <div>
              <strong>{project.status}</strong>
              <span>as checked on {project.asOf}</span>
            </div>
          </li>
          <li>
            <span className="tl-dot" aria-hidden="true" />
            <div>
              <strong>{project.expectedOpening}</strong>
              <span>
                {project.status === 'Operational'
                  ? 'opened'
                  : 'latest officially stated opening target — can shift'}
              </span>
            </div>
          </li>
          <li>
            <span className="tl-dot" aria-hidden="true" />
            <div>
              <strong>{project.sourceAgency}</strong>
              <span>implementing authority</span>
            </div>
          </li>
        </ol>
        <p className="muted">
          Route line on the map is indicative, not a surveyed alignment. Original announced
          target and package-wise progress: not publicly verified.
        </p>
      </section>

      {project.category !== 'airport' && project.stops.length > 0 && (
        <section>
          <h3>Corridor stops</h3>
          <ol className="stops">
            {project.stops.map((stop) => (
              <li key={stop}>{stop}</li>
            ))}
          </ol>
        </section>
      )}

      <ul className="highlights">
        {project.highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <section className="sources">
        <h3>Sources</h3>
        {project.sources && project.sources.length > 0 ? (
          <ul>
            {project.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Agency: {project.sourceAgency}. No direct source link yet.</p>
        )}
        <p className="muted">
          Checked {project.asOf}.{' '}
          <a href={correction} target="_blank" rel="noreferrer">
            Report a correction
          </a>
        </p>
      </section>
    </aside>
  )
}
