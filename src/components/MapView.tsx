import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import {
  CircleMarker,
  MapContainer,
  Polyline,
  TileLayer,
  ZoomControl,
  Tooltip,
  useMap,
} from 'react-leaflet'
import type { LatLngBoundsExpression } from 'leaflet'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, type City, type Project } from '../data/types'
import { boundsOf } from '../lib/geo'
import { stateInYear } from '../lib/timeline'
import { dashFor, INDIA_FIT, SEARCH_FIT_MAX } from '../lib/mapStyle'

const ESRI_BASE =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const ESRI_REF =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'


interface MapViewProps {
  projects: Project[]
  selectedId: string | null
  city: City | null
  query: string
  timeYear: number | null
  onSelect: (id: string) => void
}

function isMobile(): boolean {
  return window.innerWidth <= 820
}

function sheetPadding(): { paddingTopLeft: [number, number]; paddingBottomRight: [number, number] } {
  return {
    paddingTopLeft: [28, 28],
    paddingBottomRight: isMobile() ? [28, Math.round(window.innerHeight * 0.56)] : [430, 40],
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
      if (!touched && idleRef.current) map.fitBounds(INDIA_FIT, { padding: [8, 8], animate: false })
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
      map.fitBounds(INDIA_FIT, {
        paddingTopLeft: [8, 8],
        paddingBottomRight: [8, Math.round(window.innerHeight * 0.34)],
        animate: true,
      })
    } else {
      map.fitBounds(INDIA_FIT, { padding: [8, 8], animate: true })
    }
  }, [map, on])
  return null
}

function ViewController({
  selected,
  city,
  projects,
  query,
}: {
  selected: Project | null
  city: City | null
  projects: Project[]
  query: string
}) {
  const map = useMap()
  const first = useRef(true)

  useEffect(() => {
    const reset = () => map.fitBounds(INDIA_FIT, { padding: [8, 8], animate: true })
    window.addEventListener('india-infra:reset-view', reset)
    return () => window.removeEventListener('india-infra:reset-view', reset)
  }, [map])

  useEffect(() => {
    if (first.current) {
      first.current = false
      if (!selected && !city) return
    }
    // fitBounds/setView animate small zoom changes and jump on big ones, which avoids the
    // stretched tiles and ballooning lines that long flyTo animations produced.
    const pad = sheetPadding()
    if (selected) {
      map.fitBounds(boundsOf(selected.waypoints) as LatLngBoundsExpression, {
        ...pad,
        maxZoom: 12,
        animate: true,
      })
      return
    }
    if (city) {
      // Keep the city in the part of the map that the city panel does not cover:
      // above the bottom sheet on phones, left of the side panel on desktop.
      const offset = isMobile() ? L.point(0, Math.round(window.innerHeight * 0.15)) : L.point(170, 0)
      const cityPoint = map.project([city.lat, city.lng], city.zoom)
      const center = map.unproject(cityPoint.add(offset), city.zoom)
      map.setView(center, city.zoom, { animate: true })
      return
    }
    const q = query.trim()
    if (q.length >= 2 && projects.length > 0 && projects.length <= SEARCH_FIT_MAX) {
      const points = projects.flatMap((project) => project.waypoints)
      map.fitBounds(boundsOf(points) as LatLngBoundsExpression, { ...pad, maxZoom: 10, animate: true })
      return
    }
    if (q.length === 0) {
      map.fitBounds(INDIA_FIT, { padding: [8, 8], animate: true })
    }
  }, [city, map, projects, query, selected])

  return null
}

export function MapView({ projects, selectedId, city, query, timeYear, onSelect }: MapViewProps) {
  const selected = useMemo(
    () => PROJECTS.find((project) => project.id === selectedId) ?? null,
    [selectedId],
  )
  const visibleIds = useMemo(() => new Set(projects.map((project) => project.id)), [projects])
  const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  // Phones use whole zoom levels so map tiles are drawn at their native size (no seams, sharper text)
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 820px)').matches
  const hitWeight = coarse ? 26 : 16
  const hitRadius = coarse ? 20 : 12
  const [tilesReady, setTilesReady] = useState(false)

  return (
    <div className="map-wrap">
      {!tilesReady && (
        <div className="map-loading" role="status">
          Loading map of India…
        </div>
      )}
    <MapContainer
      bounds={INDIA_FIT}
      boundsOptions={{ padding: [8, 8] }}
      minZoom={4}
      maxZoom={16}
      zoomSnap={narrow ? 1 : 0.25}
      zoomDelta={narrow ? 1 : 0.5}
      zoomControl={false}
      className="map-root"
      attributionControl
    >
      <ZoomControl position="bottomright" />
      <TileLayer
        eventHandlers={{ load: () => setTilesReady(true) }}
        url={ESRI_BASE}
        attribution="Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors"
        keepBuffer={4}
        updateWhenZooming={false}
      />
      <TileLayer url={ESRI_REF} attribution="" keepBuffer={4} updateWhenZooming={false} />
      <SizeWatcher idle={!selected && !city && !query.trim() && timeYear === null} />
      <TimeMachineFit on={timeYear !== null} />
      <ViewController selected={selected} city={city} projects={projects} query={query} />
      {PROJECTS.map((project) => {
        const visible = visibleIds.has(project.id)
        const active = selectedId === project.id
        const color = CATEGORY_META[project.category].color
        const dimmed = selectedId !== null && !active
        const timeState = timeYear !== null ? stateInYear(project, timeYear) : null
        const dash =
          timeState === 'open'
            ? undefined
            : timeState === 'partial'
              ? '10 7'
              : timeState === 'coming'
                ? '2 8'
                : dashFor(project.status)
        let opacity = visible ? (dimmed ? 0.18 : 0.95) : 0.06
        if (visible && timeState === 'coming') opacity = dimmed ? 0.1 : 0.28
        const positions = project.segments ?? project.waypoints
        return (
          <Polyline
            key={`${project.id}-${timeState ?? 'live'}`}
            positions={positions}
            pathOptions={{
              color,
              weight: active ? 6 : 3.5,
              opacity,
              dashArray: dash,
              lineCap: 'round',
              lineJoin: 'round',
              className: active ? 'corridor corridor-active' : timeState === 'open' ? 'corridor corridor-lit' : 'corridor',
              interactive: false,
            }}
          />
        )
      })}
      {PROJECTS.filter((project) => visibleIds.has(project.id)).map((project) => (
        <Polyline
          key={`${project.id}-hit`}
          positions={project.segments ?? project.waypoints}
          pathOptions={{ color: '#000', weight: hitWeight, opacity: 0, lineCap: 'round' }}
          eventHandlers={{ click: () => onSelect(project.id) }}
        >
          <Tooltip sticky>{project.shortName}</Tooltip>
        </Polyline>
      ))}
      {PROJECTS.map((project) => {
        const visible = visibleIds.has(project.id)
        const active = selectedId === project.id
        const color = CATEGORY_META[project.category].color
        const pulse = project.category === 'airport' || project.category === 'hsr'
        return (
          <CircleMarker
            key={`${project.id}-pin`}
            center={project.pin}
            radius={active ? 9 : pulse ? 6.5 : 5}
            pathOptions={{
              color: '#071018',
              weight: 1.5,
              fillColor: color,
              fillOpacity: visible ? 0.95 : 0.12,
              className: pulse && visible ? 'hub-pin' : undefined,
              interactive: false,
            }}
          />
        )
      })}
      {PROJECTS.filter((project) => visibleIds.has(project.id)).map((project) => (
        <CircleMarker
          key={`${project.id}-pin-hit`}
          center={project.pin}
          radius={hitRadius}
          pathOptions={{ stroke: false, fillColor: '#000', fillOpacity: 0 }}
          eventHandlers={{ click: () => onSelect(project.id) }}
        >
          <Tooltip direction="top" offset={[0, -8]}>
            {project.shortName}
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
    </div>
  )
}
