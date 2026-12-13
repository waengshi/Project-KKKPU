/**
 * Ссылки «Как добраться» в картографических сервисах. Маршрут от текущего места строит
 * сам сервис (в браузере или в установленном приложении), мы не узнаём и не храним местоположение.
 * Форматы: 2GIS — как на сайте 2gis.kz (points/откуда|куда, долгота,широта);
 * Google — Maps URLs (api=1); Яндекс — параметры rtext/rtt.
 */
export type Mode = 'transit' | 'walk'
export interface Point { lat: number; lng: number }
export interface MapLink { id: '2gis' | 'google' | 'yandex'; label: string; url: string }

const f = (v: number) => v.toFixed(5)
const g = (p: Point) => `${f(p.lat)},${f(p.lng)}`

/** Маршрут до точки (или по нескольким точкам — для прогулки) */
export function routeLinks(points: Point[], mode: Mode = 'transit'): MapLink[] {
  if (!points.length) return []
  const last = points[points.length - 1]
  const dgis = points.length === 1
    ? `%7C${f(last.lng)}%2C${f(last.lat)}`
    : points.map((p) => `${f(p.lng)}%2C${f(p.lat)}`).join('%7C')
  const google = new URLSearchParams({ api: '1', destination: g(last), travelmode: mode === 'walk' ? 'walking' : 'transit' })
  if (points.length > 1) {
    google.set('origin', g(points[0]))
    if (points.length > 2) google.set('waypoints', points.slice(1, -1).map(g).join('|'))
  }
  const yandex = `https://yandex.kz/maps/?rtext=${points.length === 1 ? '~' + g(last) : points.map(g).join('~')}&rtt=${mode === 'walk' ? 'pd' : 'mt'}`
  return [
    { id: '2gis', label: '2GIS', url: `https://2gis.kz/semey/directions/points/${dgis}` },
    { id: 'google', label: 'Google Maps', url: `https://www.google.com/maps/dir/?${google.toString()}` },
    { id: 'yandex', label: 'Яндекс Карты', url: yandex },
  ]
}

/** Поиск по адресу из вакансии: точных координат у нас нет, ищет сам сервис */
export function searchLinks(address: string): MapLink[] {
  const q = /сем[еэ]й|semey/i.test(address) ? address : `${address}, Семей`
  return [
    { id: '2gis', label: '2GIS', url: `https://2gis.kz/semey/search/${encodeURIComponent(address)}` },
    { id: 'google', label: 'Google Maps', url: `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: q }).toString()}` },
    { id: 'yandex', label: 'Яндекс Карты', url: `https://yandex.kz/maps/?${new URLSearchParams({ text: q }).toString()}` },
  ]
}
