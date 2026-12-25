import { useEffect, useMemo, useRef, useState } from 'react'
import { CITIES } from './data/cities'
import { PROJECTS } from './data/projects'
import {
  CATEGORY_META,
  STATUS_ORDER,
  type Category,
  type Project,
  type Status,
  type YearFilter,
} from './data/types'
import { DetailPanel } from './components/DetailPanel'
import { MapView } from './components/MapView'
import { TimeMachine } from './components/TimeMachine'
import { cityCardSvg, SQUARE_SIZE } from './lib/card'
import { countByCategory, filterProjects, listSummary, projectsNearCity } from './lib/filters'
import { buildRoute, parseRoute } from './lib/route'
import { cityUrl, formatCityShareText, shareTargets } from './lib/share'
import { shareImage, shareLink } from './lib/shareImage'
import './index.css'

const CATEGORY_PILLS: Array<Category | 'all'> = ['all', 'expressway', 'hsr', 'metro', 'airport']

const YEAR_PILLS: Array<{ id: YearFilter; label: string }> = [
  { id: 'all', label: 'All years' },
  { id: 'open', label: 'Open now' },
  { id: '2027', label: 'Open by 2027' },
  { id: '2028+', label: '2028 or later' },
]

const BASE_TITLE = 'India Infra Map — Flagship expressways, bullet trains, metros & airports'

function ProjectList({ items, onSelect }: { items: Project[]; onSelect: (id: string) => void }) {
  if (items.length === 0) {
    return <p className="empty">No projects match these filters. Try “All status” or “All years”.</p>
  }
  return (
    <ul>
      {items.map((project) => (
        <li key={project.id}>
          <button type="button" onClick={() => onSelect(project.id)}>
            <strong>
              <i style={{ background: CATEGORY_META[project.category].color }} aria-hidden="true" />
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
  const [query, setQuery] = useState('')
  const [cityId, setCityId] = useState<string | null>(initial.cityId)
  const [selectedId, setSelectedId] = useState<string | null>(initial.projectId)
  const [timeYear, setTimeYear] = useState<number | null>(initial.year)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [cityStatus, setCityStatus] = useState<string | null>(null)
  const aboutClose = useRef<HTMLButtonElement>(null)

  const visible = useMemo(
    () => filterProjects(PROJECTS, { category, status, year, query, cityId }),
    [category, status, year, query, cityId],
  )

  const counts = useMemo(() => countByCategory(PROJECTS), [])
  const selected = PROJECTS.find((project) => project.id === selectedId) ?? null
  const city = CITIES.find((item) => item.id === cityId) ?? null
  const extraFilters = Number(status !== 'all') + Number(year !== 'all')

  // Keep the address bar shareable: /p/:id, /city/:id and ?year=.
  useEffect(() => {
    const next = buildRoute({ projectId: selected?.id ?? null, cityId, year: timeYear })
    if (next !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, '', next)
    }
    document.title = selected
      ? `${selected.name} — India Infra Map`
      : city
        ? `Projects near ${city.name} — India Infra Map`
        : BASE_TITLE
  }, [selected, city, cityId, timeYear])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null)
        setAboutOpen(false)
        setListOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (aboutOpen) aboutClose.current?.focus()
  }, [aboutOpen])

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
    if (value.trim().length >= 2 && matches.length === 1) {
      setSelectedId(matches[0].id)
    } else {
      setSelectedId(null)
    }
  }

  function resetAll() {
    setCategory('all')
    setStatus('all')
    setYear('all')
    setQuery('')
    setCityId(null)
    setSelectedId(null)
    setListOpen(false)
  }

  function chooseCity(id: string | null) {
    setCityId(id)
    setSelectedId(null)
    setListOpen(false)
    setQuery('')
  }

  async function shareCity() {
    if (!city) return
    const nearby = projectsNearCity(PROJECTS, city.id)
    const text = formatCityShareText(city, nearby)
    try {
      const result = await shareImage(
        cityCardSvg(city, nearby, PROJECTS, SQUARE_SIZE),
        SQUARE_SIZE,
        `india-infra-map-${city.id}.png`,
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

  const showSearch = query.trim().length > 0 && visible.length > 0 && !selected && !city
  const showCity = city && !selected
  const showList = listOpen && visible.length > 0 && !selected && !city && !showSearch
  const showEmpty = visible.length === 0 && !selected
  const sheetOpen = Boolean(selected || showCity || showSearch || showList || showEmpty)
  const cityText = city ? formatCityShareText(city, projectsNearCity(PROJECTS, city.id)) : ''

  return (
    <div
      className={[
        'app-shell',
        sheetOpen ? 'sheet-open' : '',
        filtersOpen ? 'filters-open' : '',
        timeYear !== null ? 'time-on' : '',
      ].join(' ')}
    >
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <h1>India Infra Map</h1>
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
            <button type="button" className="search-clear" aria-label="Clear search" onClick={() => jumpFromSearch('')}>
              ×
            </button>
          )}
        </div>
        <button type="button" className="ghost-btn about-btn" onClick={() => setAboutOpen(true)}>
          About
        </button>
      </header>

      <div className="filter-stack">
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
                <i className="dot" style={{ background: CATEGORY_META[id].color }} aria-hidden="true" />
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

      <main className="stage">
        <MapView
          projects={visible}
          selectedId={selected?.id ?? null}
          city={city}
          query={query}
          timeYear={timeYear}
          onSelect={(id) => {
            setSelectedId(id)
            setListOpen(false)
          }}
        />

        <div className="legend" aria-hidden="true">
          {Object.entries(CATEGORY_META).map(([id, meta]) => (
            <span key={id}>
              <i style={{ background: meta.color }} />
              {meta.label}
            </span>
          ))}
          <span className="legend-line">
            <b className="solid" /> Open
          </span>
          <span className="legend-line">
            <b className="dashed" /> Being built
          </span>
          <span className="legend-line">
            <b className="dotted" /> Planned
          </span>
        </div>

        <button
          type="button"
          className="count-chip"
          aria-expanded={listOpen}
          onClick={() => {
            setListOpen((open) => !open)
            setSelectedId(null)
          }}
        >
          {visible.length} project{visible.length === 1 ? '' : 's'} · {listOpen ? 'Hide list' : 'List'}
        </button>

        <button
          type="button"
          className="reset-view"
          onClick={() => window.dispatchEvent(new Event('india-infra:reset-view'))}
        >
          Reset view
        </button>

        <TimeMachine year={timeYear} onChange={setTimeYear} />

        {showEmpty && (
          <aside className="city-rail empty-state" aria-label="No matches">
            <h2>No projects match</h2>
            <p>Try a different search or clear the filters.</p>
            <button type="button" className="primary-btn" onClick={resetAll}>
              Clear all filters
            </button>
          </aside>
        )}

        {showSearch && (
          <aside className="city-rail" aria-label="Search results">
            <h2>Search results</h2>
            <p>
              {visible.length} match{visible.length === 1 ? '' : 'es'} for “{query.trim()}”
            </p>
            <ProjectList items={visible} onSelect={setSelectedId} />
          </aside>
        )}

        {showList && (
          <aside className="city-rail" aria-label="All projects">
            <div className="rail-head">
              <h2>{visible.length} projects</h2>
              <button type="button" className="icon-btn" onClick={() => setListOpen(false)} aria-label="Close list">
                ×
              </button>
            </div>
            <p>With the filters above</p>
            <ProjectList items={visible} onSelect={setSelectedId} />
          </aside>
        )}

        {showCity && city && (
          <aside className="city-rail" aria-label={`Projects near ${city.name}`}>
            <div className="rail-head">
              <h2>Near {city.name}</h2>
              <button type="button" className="icon-btn" onClick={() => chooseCity(null)} aria-label="Close city">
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
            <ProjectList items={visible} onSelect={setSelectedId} />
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
            <h2 id="about-title">India Infra Map</h2>
            <p className="credit">A Shenick Jain Product</p>
            <p>
              A free, zero-login map of India’s flagship expressways, high-speed rail, metro
              expansions, greenfield airports and mega-bridges. Tap any corridor to see its status,
              opening window and, where a like-for-like comparison exists, how much time it saves.
            </p>
            <p className="disclaimer">
              Facts were checked on 25 Dec 2026 against agency releases (PIB, NHAI, NHSRCL, metro
              corporations) and major news reports; each project lists its sources. Completion
              percentages appear only where official. Opening dates are targets and can move.
              Map lines are approximate.
            </p>
            <button ref={aboutClose} type="button" className="primary-btn" onClick={() => setAboutOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
