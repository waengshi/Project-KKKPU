import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Lang, Organization } from '../lib/types'

type LL = [number, number]

/** Плавная «река» между остановками: изгибы в разные стороны, как у Иртыша */
function meander(pts: LL[]): LL[] {
  if (pts.length < 2) return pts
  const out: LL[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]]
    const mid: LL = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const dx = b[1] - a[1]
    const dy = b[0] - a[0]
    const k = (i % 2 ? -1 : 1) * 0.28
    const c: LL = [mid[0] + dx * k * 0.65, mid[1] - dy * k / 0.65]
    for (let s = 0; s <= 16; s++) {
      const t = s / 16
      const u = 1 - t
      out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]])
    }
  }
  return out
}

const stopIcon = (n: number) => L.divIcon({ className: '', html: `<div class="stop-pin">${n}</div>`, iconSize: [34, 34], iconAnchor: [17, 17] })

function Fit({ pts }: { pts: LL[] }) {
  const map = useMap()
  useEffect(() => {
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 15, animate: false })
    else if (pts.length === 1) map.setView(pts[0], 15, { animate: false })
    // Карта при уходе со страницы может быть уже удалена: stop() тогда бросает ошибку — глушим её
    return () => { try { map.stop() } catch { /* карта уже удалена */ } }
  }, [map, pts])
  return null
}

export default function RouteMap({ orgs, lang, tilesFailedText }: { orgs: Organization[]; lang: Lang; tilesFailedText: string }) {
  const [tileErrors, setTileErrors] = useState(0)
  const pts = useMemo(() => orgs.map((o) => [o.lat, o.lng] as LL), [orgs])
  const curve = useMemo(() => meander(pts), [pts])
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <MapContainer center={pts[0] ?? [50.4111, 80.2275]} zoom={13} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        <TileLayer
          className="paper-tiles"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
          maxZoom={19}
          eventHandlers={{ tileerror: () => setTileErrors((n) => n + 1) }}
        />
        <Polyline positions={curve} pathOptions={{ color: '#9CC3DA', weight: 14, opacity: 0.55, lineCap: 'round', lineJoin: 'round' }} interactive={false} />
        <Polyline positions={curve} pathOptions={{ color: '#1F6E9C', weight: 3, dashArray: '7 9', lineCap: 'round' }} interactive={false} />
        {orgs.map((o, i) => (
          <Marker key={o.id} position={[o.lat, o.lng]} icon={stopIcon(i + 1)} title={o.name[lang]} alt={o.name[lang]} keyboard>
            <Tooltip direction="top" offset={[0, -18]}>{o.name[lang]}</Tooltip>
          </Marker>
        ))}
        <Fit pts={pts} />
      </MapContainer>
      {tileErrors > 4 && <div className="banner map-banner">{tilesFailedText}</div>}
    </div>
  )
}
