import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Pane,
  Polyline,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import type { LatLngBoundsExpression, LeafletEvent, PathOptions } from 'leaflet'
import type { Feature, FeatureCollection } from 'geojson'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, type City, type Project } from '../data/types'
import { boundsOf } from '../lib/geo'
import { stateInYear } from '../lib/timeline'
import { dashFor, INDIA_FIT, INDIA_FIT_MOBILE, INDIA_FIT_MOBILE_PADDING, SEARCH_FIT_MAX, showDetailTiles } from '../lib/mapStyle'

const ESRI_BASE =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const ESRI_REF =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'

/**
 * Land and borders drawn from Natural Earth's India point of view (public domain), so
 * India's border matches the Survey of India's map. Esri's own boundary view is never shown
 * over Jammu and Kashmir, Ladakh or Arunachal Pradesh.
 */
function IndiaBasemap() {
  const [data, setData] = useState<FeatureCollection | null>(null)
  useEffect(() => {
    let live = true
    fetch('/geo/south-asia.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (live && json) setData(json as FeatureCollection)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  if (!data) return null
  const style = (feature?: Feature): PathOptions => {
    const india = Boolean(feature?.properties?.india)
    return {
      fillColor: india ? '#34383e' : '#2a2d31',
      fillOpacity: 1,
      color: india ? '#7d8796' : '#454a52',
      weight: india ? 1.3 : 0.8,
      interactive: false,
    }
  }
  return (
    <Pane name="basemap" style={{ zIndex: 150 }}>
      <GeoJSON data={data} style={style} interactive={false} />
    </Pane>
  )
}

/** Street-level Esri tiles only where they can't show a disputed border (see showDetailTiles). */
function DetailTiles({ onReady }: { onReady: () => void }) {
  const map = useMap()
  const [on, setOn] = useState(() => showDetailTiles(map.getZoom(), map.getBounds()))
  useMapEvents({
    moveend: () => setOn(showDetailTiles(map.getZoom(), map.getBounds())),
    zoomend: () => setOn(showDetailTiles(map.getZoom(), map.getBounds())),
  })
  useEffect(() => {
    if (!on) onReady()
  }, [on, onReady])
  if (!on) return null
  return (
    <TileLayer
      eventHandlers={{ load: onReady }}
      url={ESRI_BASE}
      keepBuffer={4}
      updateWhenZooming={false}
    />
  )
}

interface MapViewProps {
  projects: Project[]
  selectedId: string | null
  city: City | null
  query: string
  timeYear: number | null
  tripProjectIds: Set<string> | null
  onSelect: (id: string) => void
}

function isMobile(): boolean {
  return window.innerWidth <= 820
}

function indiaFit() {
  return isMobile() ? INDIA_FIT_MOBILE : INDIA_FIT
}

function indiaPadding(): [number, number] {
  return isMobile() ? INDIA_FIT_MOBILE_PADDING : [8, 8]
}

function sheetPadding(): { paddingTopLeft: [number, number]; paddingBottomRight: [number, number] } {
  return {
    paddingTopLeft: [28, 28],
    paddingBottomRight: isMobile() ? [28, Math.round(window.innerHeight * 0.52)] : [430, 40],
  }
}

/**
 * Keeps Leaflet's size in step with the layout, e.g. when phone filter rows show or hide.
 * Until the person moves the map, the India view is refitted to the new size, so the
 * first view never lands too small or off-centre while the page is still settling.
 */
function SizeWatcher({ idle }: { idle: boolean }) {
  const map = useMap()
  const idleRef = useRef(idle)
  useEffect(() => {
    idleRef.current = idle
  }, [idle])
  useEffect(() => {
    const container = map.getContainer()
    let touched = false
    const markTouched = () => {
      touched = true
    }
    container.addEventListener('pointerdown', markTouched)
    container.addEventListener('wheel', markTouched, { passive: true })
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ pan: false })
      if (!touched && idleRef.current) map.fitBounds(indiaFit(), { padding: indiaPadding(), animate: false })
    })
    observer.observe(container)
    return () => {
      observer.disconnect()
      container.removeEventListener('pointerdown', markTouched)
      container.removeEventListener('wheel', markTouched)
    }
  }, [map])
  return null
}

/** On phones the time machine is a bottom sheet, so India is refitted into the space above it. */
function TimeMachineFit({ on }: { on: boolean }) {
  const map = useMap()
  const first = useRef(true)
  useEffect(() => {
    if (first.current && !on) {
      first.current = false
      return
    }
    first.current = false
    if (!isMobile()) return
    if (on) {
      map.fitBounds(indiaFit(), {
        paddingTopLeft: indiaPadding(),
        paddingBottomRight: [indiaPadding()[0], Math.round(window.innerHeight * 0.34)],
        animate: true,
      })
    } else {
      map.fitBounds(indiaFit(), { padding: indiaPadding(), animate: true })
    }
  }, [map, on])
  return null
}

function ViewController({
  selected,
  city,
  projects,
  query,
  tripProjectIds,
}: {
  selected: Project | null
  city: City | null
  projects: Project[]
  query: string
  tripProjectIds: Set<string> | null
}) {
  const map = useMap()
  const first = useRef(true)

  useEffect(() => {
    const onReset = () => map.fitBounds(indiaFit(), { padding: indiaPadding(), animate: true })
    window.addEventListener('india-infra:reset-view', onReset)
    return () => window.removeEventListener('india-infra:reset-view', onReset)
  }, [map])

  useEffect(() => {
    // A shared link (/p/…, /city/…) opens straight on its view, with no flight from all of India
    const animate = !first.current
    if (first.current) {
      first.current = false
      if (!selected && !city && !tripProjectIds) return
    }
    const pad = sheetPadding()
    if (selected) {
      map.fitBounds(boundsOf(selected.waypoints) as LatLngBoundsExpression, {
        ...pad,
        maxZoom: 12,
        animate,
      })
      return
    }
    if (tripProjectIds && tripProjectIds.size > 0) {
      const tripPoints = PROJECTS.filter((p) => tripProjectIds.has(p.id)).flatMap((p) => p.waypoints)
      if (tripPoints.length > 0) {
        map.fitBounds(boundsOf(tripPoints) as LatLngBoundsExpression, {
          ...pad,
          maxZoom: isMobile() ? 8 : 9,
          animate,
        })
        return
      }
    }
    if (city) {
      const nearbyPoints = projects.flatMap((p) => p.waypoints)
      if (nearbyPoints.length > 0) {
        map.fitBounds(boundsOf(nearbyPoints) as LatLngBoundsExpression, {
          ...pad,
          maxZoom: isMobile() ? 8.5 : Math.min(city.zoom, 10),
          animate,
        })
      } else {
        map.setView([city.lat, city.lng], isMobile() ? Math.min(city.zoom - 1, 9) : city.zoom, {
          animate,
        })
      }
      return
    }
    const q = query.trim()
    if (q.length >= 2 && projects.length > 0 && projects.length <= SEARCH_FIT_MAX) {
      const points = projects.flatMap((project) => project.waypoints)
      map.fitBounds(boundsOf(points) as LatLngBoundsExpression, {
        ...pad,
        maxZoom: 10,
        animate,
      })
      return
    }
    if (q.length === 0) {
      map.fitBounds(indiaFit(), { padding: indiaPadding(), animate })
    }
  }, [city, map, projects, query, selected, tripProjectIds])

  return null
}

function attachKeyboardA11y(
  event: LeafletEvent,
  label: string,
  onActivate: () => void,
) {
  const layer = event.target as { getElement?: () => Element | undefined }
  const el = layer.getElement?.()
  if (!el) return
  el.setAttribute('tabindex', '0')
  el.setAttribute('role', 'button')
  el.setAttribute('aria-label', label)
  el.addEventListener('keydown', (e) => {
    const ke = e as KeyboardEvent
    if (ke.key === 'Enter' || ke.key === ' ') {
      ke.preventDefault()
      onActivate()
    }
  })
}

interface TransitMapLine {
  name: string
  operator: string
  color: string | null
  url: string
  line: [number, number][]
  stations: { name: string; at: [number, number]; url: string }[]
}

/**
 * Lines that run today, from operators' official GTFS files (built into /transit/lines.json).
 * Drawn solid with a light casing so they read apart from the projects' coloured, dashed lines,
 * and only once the map is zoomed to city level.
 */
function TransitLines() {
  const map = useMap()
  const [lines, setLines] = useState<TransitMapLine[]>([])
  const [zoom, setZoom] = useState(() => map.getZoom())
  // Read the zoom after mount too: a city view can be fitted before this layer starts listening.
  useEffect(() => {
    const sync = () => setZoom(map.getZoom())
    sync()
    map.on('zoomend', sync)
    return () => {
      map.off('zoomend', sync)
    }
  }, [map])
  useEffect(() => {
    let live = true
    fetch('/transit/lines.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((d: TransitMapLine[]) => live && setLines(Array.isArray(d) ? d : []))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])
  if (zoom < 8 || lines.length === 0) return null
  return (
    <Pane name="transit-today" style={{ zIndex: 420 }}>
      {lines.map((l) => (
        <Polyline
          key={`${l.url}-casing`}
          positions={l.line}
          interactive={false}
          pathOptions={{ color: '#ffffff', weight: 9, opacity: 0.85, lineCap: 'round', lineJoin: 'round' }}
        />
      ))}
      {lines.map((l) => (
        <Polyline
          key={l.url}
          positions={l.line}
          pathOptions={{ color: l.color ?? '#1f8fff', weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round' }}
          eventHandlers={{ click: () => window.location.assign(l.url) }}
        >
          <Tooltip sticky>
            Aaj · running today: {l.name} ({l.operator}, official timetable)
          </Tooltip>
        </Polyline>
      ))}
      {zoom >= 10 &&
        lines.flatMap((l) =>
          l.stations.map((st) => (
            <CircleMarker
              key={`${l.url}-${st.url}`}
              center={st.at}
              radius={4}
              pathOptions={{ color: l.color ?? '#1f8fff', weight: 2, fillColor: '#ffffff', fillOpacity: 1 }}
              eventHandlers={{ click: () => window.location.assign(st.url) }}
            >
              <Tooltip direction="top" offset={[0, -4]}>
                {st.name} station: timetable
              </Tooltip>
            </CircleMarker>
          )),
        )}
    </Pane>
  )
}

export function MapView({
  projects,
  selectedId,
  city,
  query,
  timeYear,
  tripProjectIds,
  onSelect,
}: MapViewProps) {
  const selected = useMemo(
    () => PROJECTS.find((project) => project.id === selectedId) ?? null,
    [selectedId],
  )
  const [tilesReady, setTilesReady] = useState(false)
  const markTilesReady = useCallback(() => setTilesReady(true), [])
  const visibleIds = useMemo(() => new Set(projects.map((project) => project.id)), [projects])
  const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  const hitWeight = coarse ? 28 : 18
  const hitRadius = coarse ? 22 : 14
  // Phones use whole zoom levels so map tiles draw at their native size: no seams, sharper labels
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 820px)').matches

  return (
    <div className="map-wrap">
      {!tilesReady && (
        <div className="map-loading" role="status">
          Loading map of India…
        </div>
      )}
      <MapContainer
        bounds={indiaFit()}
        boundsOptions={{ padding: indiaPadding() }}
        minZoom={4}
        maxZoom={16}
        zoomSnap={narrow ? 1 : 0.25}
        zoomDelta={narrow ? 1 : 0.5}
        zoomControl={false}
        // Jumps of more than two zoom levels go straight to the new view: Leaflet's zoom animation
        // stretches the old tiles up to 16x, which showed giant blurry place names mid-flight
        zoomAnimationThreshold={2}
        className="map-root"
        attributionControl
      >
        <ZoomControl position="bottomright" />
        <IndiaBasemap />
        <DetailTiles onReady={markTilesReady} />
        <TileLayer
          eventHandlers={{ load: markTilesReady }}
          url={ESRI_REF}
          attribution="Borders &copy; Natural Earth (India view) | Labels and street tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors"
          keepBuffer={4}
          updateWhenZooming={false}
        />
        <SizeWatcher idle={!selected && !city && !query.trim() && timeYear === null && !tripProjectIds} />
        <TimeMachineFit on={timeYear !== null} />
        <ViewController
          selected={selected}
          city={city}
          projects={projects}
          query={query}
          tripProjectIds={tripProjectIds}
        />

        {PROJECTS.map((project) => {
          const shown = visibleIds.has(project.id)
          const active = selectedId === project.id
          const inTrip = Boolean(tripProjectIds && tripProjectIds.has(project.id))
          const tripDimmed = Boolean(tripProjectIds && tripProjectIds.size > 0 && !inTrip)
          const color = CATEGORY_META[project.category].color
          const lines = project.segments ?? [project.waypoints]

          let opacity = shown ? 0.95 : 0.08
          let weight = active || inTrip ? 6 : shown ? 3.5 : 2
          let dashArray = dashFor(project.status)
          let extraClass =
            project.status === 'Under Construction' && shown ? 'corridor-building' : ''

          if (timeYear !== null && shown) {
            const state = stateInYear(project, timeYear)
            if (state === 'open') {
              opacity = 1
              weight = active ? 6 : 4
              dashArray = undefined
              extraClass = stateInYear(project, timeYear - 1) !== 'open' ? 'corridor-lit' : ''
            } else if (state === 'partial') {
              opacity = 0.7
              weight = active ? 6 : 3
              dashArray = '10 7'
              extraClass = ''
            } else {
              opacity = 0.16
              weight = 2
              dashArray = '2 8'
              extraClass = ''
            }
          } else if ((selectedId !== null && !active) || tripDimmed) {
            opacity = shown ? 0.18 : 0.06
            extraClass = ''
          }

          return (
            <Polyline
              key={project.id}
              positions={lines}
              interactive={false}
              pathOptions={{
                color,
                weight,
                opacity,
                dashArray,
                lineCap: 'round',
                lineJoin: 'round',
                className: [
                  'corridor',
                  active || inTrip ? 'corridor-active' : '',
                  extraClass,
                ]
                  .filter(Boolean)
                  .join(' '),
              }}
            />
          )
        })}

        <TransitLines />

        {/* Wide invisible hit targets for thumb taps and keyboard Tab/Enter access */}
        {projects.map((project) => (
          <Polyline
            key={`${project.id}-hit`}
            positions={project.segments ?? [project.waypoints]}
            pathOptions={{ color: '#000', weight: hitWeight, opacity: 0, lineCap: 'round' }}
            eventHandlers={{
              click: () => onSelect(project.id),
              add: (e) =>
                attachKeyboardA11y(
                  e,
                  `${project.shortName}, ${project.status}`,
                  () => onSelect(project.id),
                ),
            }}
          >
            <Tooltip sticky>{project.shortName}</Tooltip>
          </Polyline>
        ))}

        {projects.map((project) => {
          const active = selectedId === project.id
          const inTrip = Boolean(tripProjectIds && tripProjectIds.has(project.id))
          const color = CATEGORY_META[project.category].color
          const pulse = project.category === 'airport' || project.category === 'hsr'
          const dimmed =
            (selectedId !== null && !active) ||
            Boolean(tripProjectIds && tripProjectIds.size > 0 && !inTrip) ||
            (timeYear !== null && stateInYear(project, timeYear) === 'coming')
          return (
            <CircleMarker
              key={`${project.id}-pin`}
              center={project.pin}
              radius={active || inTrip ? 9 : pulse ? 6.5 : 5}
              interactive={false}
              pathOptions={{
                color: '#071018',
                weight: 1.5,
                fillColor: color,
                fillOpacity: dimmed ? 0.25 : 0.95,
                className: pulse && !dimmed ? 'hub-pin' : undefined,
              }}
            />
          )
        })}

        {projects.map((project) => (
          <CircleMarker
            key={`${project.id}-pin-hit`}
            center={project.pin}
            radius={hitRadius}
            pathOptions={{ stroke: false, fillOpacity: 0 }}
            eventHandlers={{
              click: () => onSelect(project.id),
              add: (e) =>
                attachKeyboardA11y(
                  e,
                  `Open ${project.shortName} details`,
                  () => onSelect(project.id),
                ),
            }}
          >
            <Tooltip direction="top" offset={[0, -6]}>
              {project.shortName}
            </Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}
