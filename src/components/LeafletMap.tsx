import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import { canAnimate } from '../lib/device'
import 'leaflet/dist/leaflet.css'
import type { Category, Lang, Organization } from '../lib/types'

// Центр Семея (по справочнику hh / OSM)
const SEMEY: [number, number] = [50.4111, 80.2275]

interface Props {
  orgs: Organization[]
  categories: Category[]
  selectedId: string | null
  onSelect: (id: string) => void
  lang: Lang
  tilesFailedText: string
}

function icon(color: string, selected: boolean) {
  return L.divIcon({
    className: '',
    html: `<div class="pin${selected ? ' sel' : ''}" style="background:${color}"></div>`,
    iconSize: selected ? [30, 30] : [20, 20],
    iconAnchor: selected ? [15, 15] : [10, 10],
  })
}

/** Остановить анимацию карты, если карта ещё жива */
function safeStop(map: L.Map) {
  try { map.stop() } catch { /* карта уже удалена — останавливать нечего */ }
}

/** Подлетает к выбранной организации, а при смене фильтра показывает все точки */
function Fly({ orgs, selected }: { orgs: Organization[]; selected?: Organization }) {
  const map = useMap()
  useEffect(() => {
    if (selected) {
      // Плавный перелёт только на нормальных устройствах; на слабых — сразу на место
      if (canAnimate()) map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 15), { duration: 0.6 })
      else map.setView([selected.lat, selected.lng], Math.max(map.getZoom(), 15), { animate: false })
    } else if (orgs.length > 1) {
      map.fitBounds(L.latLngBounds(orgs.map((o) => [o.lat, o.lng] as [number, number])), { padding: [36, 36], maxZoom: 15, animate: false })
    } else if (orgs.length === 1) {
      map.setView([orgs[0].lat, orgs[0].lng], 15, { animate: false })
    }
    // Ушли со страницы посреди анимации — останавливаем её. К этому моменту карта может быть
    // уже удалена: тогда stop() бросает ошибку, и она не должна ронять приложение (это давало белый экран)
    return () => { safeStop(map) }
  }, [map, orgs, selected])
  return null
}

export default function LeafletMap({ orgs, categories, selectedId, onSelect, lang, tilesFailedText }: Props) {
  const [tileErrors, setTileErrors] = useState(0)
  const colors = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.color])), [categories])
  const selected = orgs.find((o) => o.id === selectedId)

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <MapContainer center={SEMEY} zoom={13} scrollWheelZoom style={{ height: '100%', width: '100%' }} attributionControl>
        <TileLayer
          className="paper-tiles"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
          maxZoom={19}
          eventHandlers={{ tileerror: () => setTileErrors((n) => n + 1) }}
        />
        {orgs.map((o) => (
          <Marker
            key={o.id}
            position={[o.lat, o.lng]}
            icon={icon(colors[o.category] ?? '#1F6E9C', o.id === selectedId)}
            eventHandlers={{ click: () => onSelect(o.id) }}
            keyboard
            title={o.name[lang]}
            alt={o.name[lang]}
          >
            <Tooltip direction="top" offset={[0, -12]}>{o.name[lang]}</Tooltip>
          </Marker>
        ))}
        <Fly orgs={orgs} selected={selected} />
      </MapContainer>
      {tileErrors > 4 && (
        <div className="banner map-banner">{tilesFailedText}</div>
      )}
    </div>
  )
}
