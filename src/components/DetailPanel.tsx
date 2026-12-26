import { useEffect, useRef, useState } from 'react'
import { CategoryIcon } from './CategoryIcon'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, STAGE_LABEL, type Project } from '../data/types'
import { projectCardSvg, SQUARE_SIZE } from '../lib/card'
import { formatHours, hasTimeComparison, savesLabel } from '../lib/filters'
import { CONFIDENCE_LABEL, NOT_VERIFIED, TIME_BASIS_LABEL, formatCrore, formatDate, recordFor } from '../lib/insights'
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
  const closeRef = useRef<HTMLButtonElement>(null)
  const color = CATEGORY_META[project.category].color
  const text = formatShareText(project)
  const targets = shareTargets(text)
  const timed = hasTimeComparison(project)
  const before = project.travelTimeBeforeHours ?? 0
  const after = project.travelTimeAfterHours ?? 0
  const afterWidth = timed ? Math.max(8, (after / Math.max(before, 0.1)) * 100) : 0
  const { route, note } = splitTime(project.travelTimeBefore)
  const record = recordFor(project)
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

  useEffect(() => {
    closeRef.current?.focus()
  }, [project.id])

  const correction = `${REPO_URL}/issues/new?title=${encodeURIComponent(
    `Correction: ${project.name}`,
  )}&body=${encodeURIComponent(`What should change, and the official source:\n\n${projectUrl(project)}`)}`

  return (
    <aside className="detail-panel" role="dialog" aria-modal="true" aria-label={project.name}>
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
        <button ref={closeRef} type="button" className="icon-btn" onClick={onClose} aria-label="Close details">
          ×
        </button>
      </header>

      <div className="badge-row">
        <span className={`status-badge status-${project.status.replace(/\s+/g, '-').toLowerCase()}`}>
          {project.status}
          {project.plannedTag && project.status === 'Planned' ? ' · DPR stage' : ''}
        </span>
        <span className={`conf-chip conf-${record.confidence}`} title={CONFIDENCE_LABEL[record.confidence]}>
          {record.confidence[0].toUpperCase() + record.confidence.slice(1)} confidence
        </span>
      </div>
      <p className="authority">
        {STAGE_LABEL[record.stage]} · {record.authority}
      </p>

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
            <strong style={{ color }}>{savesLabel(project)}</strong>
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
          <p className="time-basis">{TIME_BASIS_LABEL[record.travelTime.basis]}</p>
        </section>
      )}

      <div className="share-row">
        <button type="button" className="primary-btn" onClick={share}>
          {status === 'Link copied' ? 'Link copied' : 'Share'}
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
          <dd>{project.lengthKm !== undefined ? `${project.lengthKm} km` : project.capacity}</dd>
        </div>
        <div>
          <dt>Cost</dt>
          <dd>
            {project.estimatedCostCrore !== null
              ? formatCrore(project.estimatedCostCrore)
              : record.costs.some((cost) => cost.partialScope)
                ? 'Part-project figures only (see full page)'
                : NOT_VERIFIED}
          </dd>
        </div>
        <div>
          <dt>States</dt>
          <dd>{project.states.join(', ')}</dd>
        </div>
      </dl>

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
        <p className="muted">Map line is indicative, not a surveyed alignment.</p>
        <p>
          <a className="full-link" href={`/projects/${project.id}`}>
            Full project page: costs, timeline, calculator →
          </a>
        </p>
        <p className="muted">
          Checked {formatDate(record.lastVerified)}.{' '}
          <a href={correction} target="_blank" rel="noreferrer">
            Report a correction
          </a>
        </p>
      </section>
    </aside>
  )
}
