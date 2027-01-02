import { useEffect, useMemo, useRef, useState } from 'react'
import { CITIES } from './data/cities'
import { PROJECTS } from './data/projects'
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  STATUS_ORDER,
  type Category,
  type Project,
  type Status,
  type YearFilter,
} from './data/types'
import { CategoryIcon } from './components/CategoryIcon'
import { DetailPanel } from './components/DetailPanel'
import { MapBoundary } from './components/MapBoundary'
import { MapView } from './components/MapView'
import { TimeMachine } from './components/TimeMachine'
import { TripChecker } from './components/TripChecker'
import { LiveIntelPanel } from './components/LiveIntelPanel'
import { fetchIndiaQuakes, fetchIntelStatus, overallHealthBadge, type IntelStatusDoc, type QuakesEnvelope } from './lib/intel'
import { cityCardSvg, SQUARE_SIZE } from './lib/card'
import { allStates, countByCategory, filterProjects, listSummary, projectsNearCity } from './lib/filters'
import { buildRoute, parseRoute } from './lib/route'
import { cityUrl, formatCityShareText, shareTargets, SITE_URL } from './lib/share'
import { delayLabel, formatDelaysShareText, promiseRows } from './lib/promises'
import { shareImage, shareLink } from './lib/shareImage'
import { checkTrip } from './lib/trip'
import { cityMeta, HOME_META, projectMeta } from './lib/pages'
import { darshanSlotHome, sjTravelHome } from './lib/sisterLinks'
import './index.css'

const CATEGORY_PILLS: Array<Category | 'all'> = ['all', ...CATEGORY_ORDER]
const STATES = allStates(PROJECTS)

const YEAR_PILLS: Array<{ id: YearFilter; label: string }> = [
  { id: 'all', label: 'All years' },
  { id: 'open', label: 'Open now' },
  { id: '2027', label: 'Open by 2027' },
  { id: '2028+', label: '2028 or later' },
]

const BASE_TITLE = HOME_META.title

function ProjectList({
  items,
  onSelect,
  onReset,
}: {
  items: Project[]
  onSelect: (id: string) => void
  onReset: () => void
}) {
  if (items.length === 0) {
    return (
      <div className="empty-box">
        <p className="empty">No projects match these filters. Try clearing filters or searching another city.</p>
        <button type="button" className="primary-btn" onClick={onReset}>
          Clear all filters
        </button>
      </div>
    )
  }
  return (
    <ul>
      {items.map((project) => (
        <li key={project.id}>
          <button type="button" onClick={() => onSelect(project.id)}>
            <strong>
              <CategoryIcon
                category={project.category}
                color={CATEGORY_META[project.category].color}
                size={14}
              />
              {project.shortName}
            </strong>
            <span>{listSummary(project)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export default function App() {
  const initial = useMemo(() => parseRoute(window.location.pathname, window.location.search), [])
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [status, setStatus] = useState<Status | 'all'>('all')
  const [year, setYear] = useState<YearFilter>('all')
  const [stateName, setStateName] = useState<string>('')
  const [query, setQuery] = useState('')
  const [cityId, setCityId] = useState<string | null>(initial.cityId)
  const [selectedId, setSelectedId] = useState<string | null>(initial.projectId)
  const [timeYear, setTimeYear] = useState<number | null>(initial.year)
  const [tripOpen, setTripOpen] = useState(false)
  const [tripFrom, setTripFrom] = useState('mumbai')
  const [tripTo, setTripTo] = useState('ahmedabad')
  const [aboutOpen, setAboutOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [delaysOpen, setDelaysOpen] = useState(false)
  const [intelOpen, setIntelOpen] = useState(false)
  const [intelStatus, setIntelStatus] = useState<IntelStatusDoc | null>(null)
  const [intelQuakes, setIntelQuakes] = useState<QuakesEnvelope | null>(null)
  const [intelError, setIntelError] = useState<string | null>(null)
  const [intelReloadTick, setIntelReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchIntelStatus(), fetchIndiaQuakes()])
      .then(([st, qk]) => {
        if (cancelled) return
        setIntelStatus(st)
        setIntelQuakes(qk)
        setIntelError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setIntelError(err instanceof Error ? err.message : 'Network error')
      })
    return () => {
      cancelled = true
    }
  }, [intelReloadTick])

  const intelBadge = overallHealthBadge(intelStatus, Boolean(intelError))
  const delayRows = useMemo(() => promiseRows(PROJECTS), [])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [cityStatus, setCityStatus] = useState<string | null>(null)
  const aboutClose = useRef<HTMLButtonElement>(null)
  const intelChipRef = useRef<HTMLButtonElement>(null)
  const intelCloseRestore = useRef(false)

  const visible = useMemo(
    () => filterProjects(PROJECTS, { category, status, year, query, cityId, state: stateName || null }),
    [category, status, year, query, cityId, stateName],
  )

  const tripResult = useMemo(
    () => (tripOpen ? checkTrip(PROJECTS, tripFrom, tripTo) : null),
    [tripOpen, tripFrom, tripTo],
  )
  const tripProjectIds = useMemo(
    () => (tripOpen && tripResult ? new Set(tripResult.matches.map((p) => p.id)) : null),
    [tripOpen, tripResult],
  )

  const counts = useMemo(() => countByCategory(PROJECTS), [])
  const selected = PROJECTS.find((project) => project.id === selectedId) ?? null
  const city = CITIES.find((item) => item.id === cityId) ?? null
  const extraFilters = Number(status !== 'all') + Number(year !== 'all') + Number(stateName !== '')

  useEffect(() => {
    const next = buildRoute({ projectId: selected?.id ?? null, cityId, year: timeYear })
    if (next !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, '', next)
    }
    document.title = selected
      ? projectMeta(selected).title
      : city
        ? cityMeta(city, PROJECTS).title
        : BASE_TITLE
  }, [selected, city, cityId, timeYear])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null)
        setAboutOpen(false)
        setListOpen(false)
        setTripOpen(false)
        setDelaysOpen(false)
        setIntelOpen((open) => {
          if (open) intelCloseRestore.current = true
          return false
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (aboutOpen) aboutClose.current?.focus()
  }, [aboutOpen])

  useEffect(() => {
    if (!intelOpen && intelCloseRestore.current) {
      intelCloseRestore.current = false
      intelChipRef.current?.focus()
    }
  }, [intelOpen])

  function resetAll() {
    setCategory('all')
    setStatus('all')
    setYear('all')
    setStateName('')
    setQuery('')
    setCityId(null)
    setSelectedId(null)
    setListOpen(false)
    setTripOpen(false)
    setDelaysOpen(false)
    setIntelOpen(false)
  }

  function jumpFromSearch(value: string) {
    setQuery(value)
    const matches = filterProjects(PROJECTS, {
      category: 'all',
      status: 'all',
      year: 'all',
      query: value,
      cityId: null,
    })
    setCityId(null)
    setListOpen(false)
    setTripOpen(false)
    setDelaysOpen(false)
    setIntelOpen(false)
    if (value.trim().length >= 2 && matches.length === 1) {
      setSelectedId(matches[0].id)
    } else {
      setSelectedId(null)
    }
  }

  function chooseCity(id: string | null) {
    setCityId(id)
    setSelectedId(null)
    setListOpen(false)
    setTripOpen(false)
    setDelaysOpen(false)
    setIntelOpen(false)
    setQuery('')
  }

  function openTripChecker() {
    setTripOpen((open) => !open)
    setSelectedId(null)
    setCityId(null)
    setListOpen(false)
    setDelaysOpen(false)
    setIntelOpen(false)
    setTimeYear(null)
  }

  async function shareCity() {
    if (!city) return
    const nearby = projectsNearCity(PROJECTS, city.id)
    const text = formatCityShareText(city, nearby)
    try {
      const result = await shareImage(
        cityCardSvg(city, nearby, PROJECTS, SQUARE_SIZE),
        SQUARE_SIZE,
        `bharatbuild-${city.id}.png`,
        text,
      )
      if (result === 'downloaded') {
        setCityStatus('Card saved')
        window.setTimeout(() => setCityStatus(null), 2000)
      }
    } catch {
      const result = await shareLink(`Projects near ${city.name}`, text, cityUrl(city))
      if (result === 'copied') setCityStatus('Link copied')
      window.setTimeout(() => setCityStatus(null), 2000)
    }
  }

  const showTrip = tripOpen && !selected
  const showSearch = query.trim().length > 0 && !selected && !city && !showTrip
  const showCity = Boolean(city && !selected && !showTrip)
  const showList = listOpen && !selected && !city && !showSearch && !showTrip
  const showDelays = delaysOpen && !listOpen && !selected && !city && !showSearch && !showTrip
  const showIntel = intelOpen && !listOpen && !delaysOpen && !selected && !city && !showSearch && !showTrip
  const showEmpty = visible.length === 0 && !showSearch && !showList && !showDelays && !showIntel && !showCity && !showTrip && !selected
  const sheetOpen = Boolean(selected || showCity || showSearch || showList || showDelays || showIntel || showTrip || showEmpty)
  const cityText = city ? formatCityShareText(city, projectsNearCity(PROJECTS, city.id)) : ''

  return (
    <div
      className={[
        'app-shell',
        sheetOpen ? 'sheet-open' : '',
        filtersOpen ? 'filters-open' : '',
        timeYear !== null ? 'time-on' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <h1>Bharat Build</h1>
            <p>A Shenick Jain Product</p>
          </div>
        </div>
        <div className="search">
          <label>
            <span className="sr-only">Search projects</span>
            <input
              type="search"
              value={query}
              onChange={(event) => jumpFromSearch(event.target.value)}
              placeholder="Search Jewar, Chennai, Bullet…"
              enterKeyHint="search"
            />
          </label>
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => jumpFromSearch('')}
            >
              ×
            </button>
          )}
        </div>
        <div className="top-actions">
          <button
            type="button"
            className={tripOpen ? 'ghost-btn trip-btn active-btn' : 'ghost-btn trip-btn'}
            aria-pressed={tripOpen}
            onClick={openTripChecker}
          >
            From → To
          </button>
          <a className="ghost-btn directory-btn" href="/transit" title="Aaj: metro, bus and train timetables running today">
            Transit
          </a>
          <a className="ghost-btn near-me-btn" href="/near-me">
            Near me
          </a>
          <a className="ghost-btn directory-btn" href="/projects">
            Directory
          </a>
          <button
            type="button"
            className="ghost-btn about-btn"
            onClick={() => {
              setAboutOpen(true)
              setIntelOpen(false)
              setDelaysOpen(false)
              setListOpen(false)
            }}
          >
            About
          </button>
        </div>
      </header>

      <div className="filter-stack">
        <div className="pill-scroll">
        <div className="pill-row" role="group" aria-label="Project category">
          {CATEGORY_PILLS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={category === id}
              className={category === id ? 'pill active' : 'pill'}
              onClick={() => setCategory(id)}
            >
              {id !== 'all' && (
                <CategoryIcon
                  category={id}
                  color={category === id ? '#0b1016' : CATEGORY_META[id].color}
                  size={14}
                />
              )}
              {id === 'all' ? 'All' : CATEGORY_META[id].label}
              <span>{counts[id]}</span>
            </button>
          ))}
          <button
            type="button"
            className={extraFilters ? 'pill filters-toggle has-active' : 'pill filters-toggle'}
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
          >
            Filters{extraFilters ? ` · ${extraFilters}` : ''}
          </button>
        </div>
        </div>

        <div className="desktop-combined-row">
          <div className="pill-row optional-row" role="group" aria-label="Status filter">
            <button
              type="button"
              aria-pressed={status === 'all'}
              className={status === 'all' ? 'pill active' : 'pill'}
              onClick={() => setStatus('all')}
            >
              All status
            </button>
            {STATUS_ORDER.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={status === item}
                className={status === item ? 'pill active' : 'pill'}
                onClick={() => setStatus(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <label className="state-select optional-row">
            <span className="sr-only">State or union territory</span>
            <select value={stateName} onChange={(event) => setStateName(event.target.value)}>
              <option value="">All states</option>
              {STATES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div className="pill-row year-row optional-row" role="group" aria-label="Opening year">
            {YEAR_PILLS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={year === item.id}
                className={year === item.id ? 'pill active' : 'pill'}
                onClick={() => setYear(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pill-scroll">
        <div className="pill-row" role="group" aria-label="Near my city">
          <button
            type="button"
            aria-pressed={cityId === null}
            className={cityId === null ? 'pill active' : 'pill'}
            onClick={() => chooseCity(null)}
          >
            All India
          </button>
          {CITIES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={cityId === item.id}
              className={cityId === item.id ? 'pill active' : 'pill'}
              onClick={() => chooseCity(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
        </div>
      </div>

      <main className="stage">
        <MapBoundary>
          <MapView
            projects={visible}
            selectedId={selected?.id ?? null}
            city={city}
            query={query}
            timeYear={timeYear}
            tripProjectIds={tripProjectIds}
            onSelect={(id) => {
              setSelectedId(id)
              setListOpen(false)
              setDelaysOpen(false)
              setIntelOpen(false)
            }}
          />
        </MapBoundary>

        <div className="legend" aria-label="Map legend">
          {Object.entries(CATEGORY_META).map(([id, meta]) => (
            <span key={id}>
              <CategoryIcon category={id as Category} color={meta.color} size={13} />
              <span className="legend-label">{meta.label}</span>
              <span className="legend-short">{meta.short}</span>
            </span>
          ))}
          <span className="legend-line">
            <b className="solid" /> Open
          </span>
          <span className="legend-line">
            <b className="dashed" /> Building
          </span>
          <span className="legend-line">
            <b className="dotted" /> Planned
          </span>
          <span className="legend-line" title="Lines running today, drawn from the operator's official timetable file. Zoom in to a city to see them.">
            <b className="today" /> Aaj: running today
          </span>
          <span className="legend-note">Project lines are indicative</span>
        </div>

        <div className="map-top-left">
          <button
            type="button"
            className="count-chip"
            aria-expanded={listOpen}
            onClick={() => {
              setListOpen((open) => !open)
              setDelaysOpen(false)
              setIntelOpen(false)
              setSelectedId(null)
              setTripOpen(false)
            }}
          >
            {visible.length} project{visible.length === 1 ? '' : 's'} · {listOpen ? 'Hide list' : 'List'}
          </button>
          <button
            type="button"
            className="count-chip delays-chip"
            aria-expanded={showDelays}
            onClick={() => {
              setDelaysOpen((open) => !open)
              setIntelOpen(false)
              setListOpen(false)
              setSelectedId(null)
              setTripOpen(false)
            }}
          >
            Promised vs now
          </button>
          <button
            ref={intelChipRef}
            type="button"
            className="count-chip intel-chip"
            aria-expanded={showIntel}
            aria-controls="live-intel-panel"
            onClick={() => {
              setIntelOpen((open) => !open)
              setDelaysOpen(false)
              setListOpen(false)
              setSelectedId(null)
              setTripOpen(false)
            }}
          >
            Data &amp; Seismic · <span className={`intel-dot tone-${intelBadge.tone}`}>{intelBadge.label}</span>
          </button>
          {(selected || city || query.trim() || tripOpen) && (
            <button
              type="button"
              className="reset-view"
              onClick={() => window.dispatchEvent(new Event('india-infra:reset-view'))}
            >
              Reset view
            </button>
          )}
        </div>

        <TimeMachine
          year={timeYear}
          onChange={(y) => {
            setTimeYear(y)
            if (y !== null) setTripOpen(false)
          }}
          onSelectProject={(id) => {
            setSelectedId(id)
            setListOpen(false)
            setTripOpen(false)
            setDelaysOpen(false)
            setIntelOpen(false)
          }}
        />

        {showEmpty && (
          <aside className="city-rail empty-state" aria-label="No matching projects">
            <h2>No projects match</h2>
            <p>Try a different filter combination or reset all filters.</p>
            <button type="button" className="primary-btn" onClick={resetAll}>
              Clear all filters
            </button>
          </aside>
        )}

        {showSearch && (
          <aside className="city-rail" aria-label="Search results">
            <div className="detail-handle" />
            <h2>Search results</h2>
            <p>
              {visible.length} match{visible.length === 1 ? '' : 'es'} for “{query.trim()}”
            </p>
            <ProjectList items={visible} onSelect={setSelectedId} onReset={resetAll} />
          </aside>
        )}

        {showIntel && (
          <LiveIntelPanel
            status={intelStatus}
            quakes={intelQuakes}
            error={intelError}
            onRetry={() => setIntelReloadTick((n) => n + 1)}
            onClose={() => {
              intelCloseRestore.current = true
              setIntelOpen(false)
            }}
          />
        )}

        {showDelays && (
          <aside className="city-rail" aria-label="Promised vs now">
            <div className="detail-handle" />
            <div className="rail-head">
              <h2>Promised vs now</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDelaysOpen(false)}
                aria-label="Close promised vs now"
              >
                ×
              </button>
            </div>
            <p>Each project’s earlier promised date beside today’s, with sources. Longest delay first.</p>
            <div className="share-row">
              <a
                className="ghost-btn"
                href={shareTargets(formatDelaysShareText(delayRows, `${SITE_URL}/`)).whatsapp}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
              <a
                className="ghost-btn"
                href={shareTargets(formatDelaysShareText(delayRows, `${SITE_URL}/`)).x}
                target="_blank"
                rel="noreferrer"
              >
                X
              </a>
            </div>
            <ul>
              {delayRows.map(({ entry, project }) => (
                <li key={project.id}>
                  <button type="button" onClick={() => setSelectedId(project.id)}>
                    <strong>
                      <CategoryIcon
                        category={project.category}
                        color={CATEGORY_META[project.category].color}
                        size={14}
                      />
                      {project.shortName}
                    </strong>
                    <span>
                      Promised {entry.promisedLabel} · {entry.nowLabel}
                    </span>
                    <span className="late">{delayLabel(entry)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}

        {showList && (
          <aside className="city-rail" aria-label="All projects">
            <div className="detail-handle" />
            <div className="rail-head">
              <h2>{visible.length} projects</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setListOpen(false)}
                aria-label="Close list"
              >
                ×
              </button>
            </div>
            <p>With the filters above</p>
            <a className="list-directory-link" href="/projects">
              Open the full directory with costs and sources →
            </a>
            <a className="list-directory-link" href="/transit">
              Aaj: metro, bus and train timetables running today →
            </a>
            <ProjectList items={visible} onSelect={setSelectedId} onReset={resetAll} />
          </aside>
        )}

        {showTrip && (
          <TripChecker
            fromId={tripFrom}
            toId={tripTo}
            onChange={(f, t) => {
              setTripFrom(f)
              setTripTo(t)
            }}
            onSelectProject={(id) => {
              setSelectedId(id)
            }}
            onClose={() => setTripOpen(false)}
          />
        )}

        {showCity && city && (
          <aside className="city-rail" aria-label={`Projects near ${city.name}`}>
            <div className="detail-handle" />
            <div className="rail-head">
              <h2>Near {city.name}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => chooseCity(null)}
                aria-label="Clear city"
              >
                ×
              </button>
            </div>
            <p>Ranked by travel time saved</p>
            <div className="share-row city-share">
              <button type="button" className="primary-btn" onClick={shareCity}>
                {cityStatus ?? 'Share my city card'}
              </button>
              <a
                className="ghost-btn"
                href={shareTargets(cityText).whatsapp}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
            </div>
            <ProjectList items={visible} onSelect={setSelectedId} onReset={resetAll} />
          </aside>
        )}

        {selected && <DetailPanel project={selected} onClose={() => setSelectedId(null)} />}
      </main>

      {aboutOpen && (
        <div className="modal-backdrop" onClick={() => setAboutOpen(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="about-title">Bharat Build</h2>
            <p className="credit">A Shenick Jain Product</p>
            <p>
              A free, zero-login map and directory of India’s major expressways, bullet train and rail
              corridors, metro lines, airports, bridges and ports. Tap any line for status, targets and
              sources, or open the <a href="/projects">project directory</a>.
            </p>
            <p className="disclaimer">
              Every cost and date links to its source and was checked on 25 December 2026. Where no
              source states a figure, the site says “Not publicly verified”. Targets can shift, and map
              lines are indicative sketches, not surveyed alignments. See{' '}
              <a href="/data">data and sources</a> for methods and limitations.
            </p>
            <p className="sister-line">
              From the same maker:{' '}
              <a href={darshanSlotHome()} rel="noopener" target="_blank">
                <b>DarshanSlot</b>: temple darshan slots
              </a>{' '}
              ·{' '}
              <a href={sjTravelHome()} rel="noopener" target="_blank">
                <b>SJ Tours and Travels</b>: plan the trip
              </a>
            </p>
            <button
              ref={aboutClose}
              type="button"
              className="primary-btn"
              onClick={() => setAboutOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
