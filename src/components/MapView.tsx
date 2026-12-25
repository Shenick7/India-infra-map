import { useEffect, useMemo } from 'react'
import {
  CircleMarker,
  MapContainer,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet'
import type { LatLngBoundsExpression, LatLngExpression } from 'leaflet'
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, type City, type Project } from '../data/types'
import { boundsOf } from '../lib/geo'

const INDIA_CENTER: LatLngExpression = [22.6, 79.2]
const ESRI_BASE =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const ESRI_REF =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'

interface MapViewProps {
  projects: Project[]
  selectedId: string | null
  city: City | null
  query: string
  onSelect: (id: string) => void
}

function sheetPadding(): { paddingTopLeft: [number, number]; paddingBottomRight: [number, number] } {
  const mobile = window.innerWidth <= 820
  return {
    paddingTopLeft: [36, 36],
    paddingBottomRight: mobile ? [36, Math.round(window.innerHeight * 0.52)] : [420, 48],
  }
}

function FlyController({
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

  useEffect(() => {
    const pad = sheetPadding()
    if (selected) {
      const bounds = boundsOf(selected.waypoints) as LatLngBoundsExpression
      map.flyToBounds(bounds, { ...pad, maxZoom: 11, duration: 0.85 })
      return
    }
    if (city) {
      map.flyTo([city.lat, city.lng], city.zoom, { duration: 0.9 })
      return
    }
    if (query.trim() && projects.length > 0) {
      const points = projects.flatMap((project) => project.waypoints)
      const bounds = boundsOf(points) as LatLngBoundsExpression
      map.flyToBounds(bounds, { ...pad, maxZoom: 10, duration: 0.85 })
      return
    }
    map.flyTo(INDIA_CENTER, 5, { duration: 0.7 })
  }, [city, map, projects, query, selected])

  return null
}

export function MapView({ projects, selectedId, city, query, onSelect }: MapViewProps) {
  const selected = useMemo(
    () => PROJECTS.find((project) => project.id === selectedId) ?? null,
    [selectedId],
  )
  const visibleIds = useMemo(() => new Set(projects.map((project) => project.id)), [projects])

  return (
    <MapContainer
      center={INDIA_CENTER}
      zoom={5}
      minZoom={4}
      maxZoom={16}
      zoomControl={false}
      className="map-root"
      attributionControl
    >
      <TileLayer
        url={ESRI_BASE}
        attribution="Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors"
      />
      <TileLayer url={ESRI_REF} attribution="" />
      <FlyController selected={selected} city={city} projects={projects} query={query} />
      {PROJECTS.map((project) => {
        const visible = visibleIds.has(project.id)
        const active = selectedId === project.id
        const color = CATEGORY_META[project.category].color
        const dimmed = selectedId !== null && !active
        return (
          <Polyline
            key={project.id}
            positions={project.waypoints}
            pathOptions={{
              color,
              weight: active ? 6 : 3.5,
              opacity: visible ? (dimmed ? 0.18 : 0.95) : 0.06,
              lineCap: 'round',
              lineJoin: 'round',
              className: active ? 'corridor corridor-active' : 'corridor',
            }}
            eventHandlers={{
              click: () => onSelect(project.id),
            }}
          >
            <Tooltip sticky>{project.shortName}</Tooltip>
          </Polyline>
        )
      })}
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
            }}
            eventHandlers={{
              click: () => onSelect(project.id),
            }}
          >
            <Tooltip direction="top" offset={[0, -6]}>
              {project.shortName}
            </Tooltip>
          </CircleMarker>
        )
      })}
    </MapContainer>
  )
}
