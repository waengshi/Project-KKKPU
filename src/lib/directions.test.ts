import { describe, expect, it } from 'vitest'
import { routeLinks, searchLinks } from './directions'

describe('ссылки «Как добраться»', () => {
  it('маршрут до одной точки: откуда — текущее место, куда — координаты', () => {
    const [dgis, google, yandex] = routeLinks([{ lat: 50.43078, lng: 80.26601 }])
    expect(dgis.url).toBe('https://2gis.kz/semey/directions/points/%7C80.26601%2C50.43078')
    expect(google.url).toContain('destination=50.43078%2C80.26601')
    expect(google.url).toContain('travelmode=transit')
    expect(yandex.url).toBe('https://yandex.kz/maps/?rtext=~50.43078,80.26601&rtt=mt')
  })
  it('пешая прогулка по нескольким точкам', () => {
    const pts = [{ lat: 50.4, lng: 80.2 }, { lat: 50.41, lng: 80.21 }, { lat: 50.42, lng: 80.22 }]
    const [dgis, google, yandex] = routeLinks(pts, 'walk')
    expect(dgis.url).toContain('80.20000%2C50.40000%7C80.21000%2C50.41000%7C80.22000%2C50.42000')
    expect(google.url).toContain('travelmode=walking')
    expect(google.url).toContain('waypoints=50.41000%2C80.21000')
    expect(yandex.url).toContain('rtt=pd')
  })
  it('поиск по адресу добавляет город', () => {
    const [, google] = searchLinks('ул. Абая, 1')
    expect(new URL(google.url).searchParams.get('query')).toBe('ул. Абая, 1, Семей')
  })
})
