import { useEffect, useMemo, useState } from 'react'
import { CITIES } from './data/cities'
import { PROJECTS } from './data/projects'
import {
  CATEGORY_META,
  STATUS_ORDER,
  type Category,
  type Status,
  type YearFilter,
} from './data/types'
import { DetailPanel } from './components/DetailPanel'
import { MapView } from './components/MapView'
import { countByCategory, filterProjects, formatHours, hoursSaved } from './lib/filters'
import './index.css'

const CATEGORY_PILLS: Array<Category | 'all'> = [
  'all',
  'expressway',
  'hsr',
  'metro',
  'airport',
]

const YEAR_PILLS: Array<{ id: YearFilter; label: string }> = [
  { id: 'all', label: 'All years' },
  { id: 'open', label: 'Open now' },
  { id: '2026', label: '2026' },
  { id: '2027', label: '2027' },
  { id: '2028+', label: '2028+' },
]

export default function App() {
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [status, setStatus] = useState<Status | 'all'>('all')
  const [year, setYear] = useState<YearFilter>('all')
  const [query, setQuery] = useState('')
  const [cityId, setCityId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const id = new URLSearchParams(window.location.search).get('project')
    return id && PROJECTS.some((project) => project.id === id) ? id : null
  })
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)

  const visible = useMemo(
    () =>
      filterProjects(PROJECTS, {
        category,
        status,
        year,
        query,
        cityId,
      }),
    [category, status, year, query, cityId],
  )

  const counts = useMemo(() => countByCategory(PROJECTS), [])
  const selected = visible.find((project) => project.id === selectedId) ?? null
  const city = CITIES.find((item) => item.id === cityId) ?? null

  useEffect(() => {
    const url = new URL(window.location.href)
    if (selectedId) url.searchParams.set('project', selectedId)
    else url.searchParams.delete('project')
    window.history.replaceState(null, '', url)
  }, [selectedId])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null)
        setAboutOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function resetAll() {
    setCategory('all'); setStatus('all'); setYear('all')
    setQuery(''); setCityId(null); setSelectedId(null)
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
    if (value.trim() && matches.length === 1) {
      setSelectedId(matches[0].id)
    } else {
      setSelectedId(null)
    }
  }

  return (
    <div className={selected || city || query.trim() ? 'app-shell sheet-open' : 'app-shell'}>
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
              value={query}
              onChange={(event) => jumpFromSearch(event.target.value)}
              placeholder="Search Jewar, Chennai, Bullet…"
              type="search"
            />
          </label>
          {query && (
            <button type="button" className="search-clear" aria-label="Clear search"
              onClick={() => jumpFromSearch('')}>×</button>
          )}
        </div>
        <button type="button" className="ghost-btn about-btn" onClick={() => setAboutOpen(true)}>
          About
        </button>
      </header>

      <div className={filtersOpen ? "filter-stack filters-open" : "filter-stack"}>
        <div className="pill-row" role="tablist" aria-label="Project category">
          {CATEGORY_PILLS.map((id) => (
            <button
              key={id}
              type="button"
              className={category === id ? 'pill active' : 'pill'}
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
            >
              {id === 'all' ? 'All' : CATEGORY_META[id].label}
              <span>{counts[id]}</span>
            </button>
          ))}
          <button type="button" className="pill filters-toggle" aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((v) => !v)}>
            {filtersOpen ? 'Fewer filters' : 'More filters'}
          </button>
        </div>
        <div className="pill-row more-filters" aria-label="Status filter">
          <button
            type="button"
            className={status === 'all' ? 'pill active' : 'pill'}
            aria-pressed={status === 'all'}
            onClick={() => setStatus('all')}
          >
            All status
          </button>
          {STATUS_ORDER.map((item) => (
            <button
              key={item}
              type="button"
              className={status === item ? 'pill active' : 'pill'}
              aria-pressed={status === item}
              onClick={() => setStatus(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="pill-row more-filters" aria-label="Near my city">
          <button
            type="button"
            className={cityId === null ? 'pill active' : 'pill'}
            onClick={() => {
              setCityId(null)
              setSelectedId(null)
            }}
          >
            All India
          </button>
          {CITIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cityId === item.id ? 'pill active' : 'pill'}
              onClick={() => {
                setCityId(item.id)
                setSelectedId(null)
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="pill-row year-row more-filters" aria-label="Timeline">
          <span className="year-label">India 2025 → 2030</span>
          {YEAR_PILLS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={year === item.id ? 'pill active' : 'pill'}
              aria-pressed={year === item.id}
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
          onSelect={setSelectedId}
        />

        <div className="legend" aria-label="Map legend">
          {Object.entries(CATEGORY_META).map(([id, meta]) => (
            <span key={id}>
              <i style={{ background: meta.color }} />
              {meta.label}
            </span>
          ))}
          <span className="legend-note">Solid open · dashed building · dotted planned</span>
        </div>

        <button type="button" className="reset-view"
          onClick={() => window.dispatchEvent(new Event('india-infra:reset-view'))}>
          Reset view
        </button>

        {!selected && !city && !query.trim() && (
          <div className="count-chip">
            {visible.length} project{visible.length === 1 ? '' : 's'} on the map
          </div>
        )}

        {visible.length === 0 && (
          <aside className="city-rail empty-state">
            <h2>No projects match</h2>
            <p>Try a different search or clear the filters.</p>
            <button type="button" className="primary-btn" onClick={resetAll}>Clear all filters</button>
          </aside>
        )}

        {query.trim() && visible.length > 0 && !selected && !city && (
          <aside className="city-rail">
            <h2>Search results</h2>
            <p>
              {visible.length} match{visible.length === 1 ? '' : 'es'} for “{query.trim()}”
            </p>
            <ul>
              {visible.map((project) => (
                <li key={project.id}>
                  <button type="button" onClick={() => setSelectedId(project.id)}>
                    <strong>{project.shortName}</strong>
                    <span>
                      Saves {formatHours(hoursSaved(project))} · {project.status}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}

        {city && !selected && (
          <aside className="city-rail">
            <h2>Near {city.name}</h2>
            <p>Ranked by travel-time savings</p>
            <ul>
              {visible.map((project) => (
                <li key={project.id}>
                  <button type="button" onClick={() => setSelectedId(project.id)}>
                    <strong>{project.shortName}</strong>
                    <span>
                      Saves {formatHours(hoursSaved(project))} · {project.status}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}

        {selected && <DetailPanel project={selected} onClose={() => setSelectedId(null)} />}
      </main>

      {aboutOpen && (
        <div className="modal-backdrop" onClick={() => setAboutOpen(false)}>
          <div
            className="modal"
            role="dialog" aria-modal="true"
            aria-labelledby="about-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="about-title">India Infra Map</h2>
            <p className="credit">A Shenick Jain Product</p>
            <p>
              A free, zero-login observatory of India’s flagship expressways, high-speed rail,
              metro expansions, greenfield airports and mega-bridges. Click any glowing corridor
              to see completion, opening window, and how many hours it cuts from a trip.
            </p>
            <p className="disclaimer">
              Completion percentages and opening timelines are curated public estimates as of
              Late 2026. They can shift with official updates from NHAI, NHSRCL, metro agencies,
              AAI and Indian Railways.
            </p>
            <button type="button" className="primary-btn" onClick={() => setAboutOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
