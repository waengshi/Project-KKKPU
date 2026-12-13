import { Suspense, useMemo, useState } from 'react'
import { lazyRetry } from '../lib/recover'
import { Link } from 'react-router-dom'
import { fmtDate, useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { LITE } from '../lib/device'
import { isConstrainedNetwork } from '../lib/net'
import type { Organization } from '../lib/types'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { Directions } from '../components/Directions'
import { StatusBadge } from '../components/Status'
import { RouteSketch } from '../mentor/parts'

const RouteMap = lazyRetry(() => import('../components/RouteMap'))

// Прогулка по центру: ворота крепости → музей Достоевского → площадь Абая → Центральный парк → парк Победы
const WALK = ['yamyshev-gates', 'dostoevsky-museum', 'abai-square', 'central-park', 'victory-park']

/** Расстояние по прямой между точками, км (для оценки длины прогулки) */
function km(a: Organization, b: Organization) {
  const r = Math.PI / 180
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r)
  const y = (b.lat - a.lat) * r
  return Math.sqrt(x * x + y * y) * 6371
}

function PlaceCard({ o }: { o: Organization }) {
  const { L } = useLang()
  return (
    <article className="card place">
      <div className="row" style={{ alignItems: 'center', gap: 8 }}><StatusBadge status={o.status} /></div>
      <h3 className="h3" style={{ marginTop: 8 }}><Link to={`/organizations/${o.id}`}>{L(o.name)}</Link></h3>
      <p className="dtext">{L(o.about)}</p>
      <p className="note">{L(o.address)} · <Link to={`/map?org=${o.id}`}>{L({ ru: 'на карте', kk: 'картада' })}</Link></p>
      <Directions points={[{ lat: o.lat, lng: o.lng }]} />
    </article>
  )
}

export default function City() {
  const { L, lang } = useLang()
  const { data } = useData()
  const [mapWanted, setMapWanted] = useState(() => !LITE && !isConstrainedNetwork())
  const walk = useMemo(() => WALK.map((id) => data.organizations.find((o) => o.id === id)).filter(Boolean) as Organization[], [data.organizations])
  const dist = walk.slice(1).reduce((s, o, i) => s + km(walk[i], o), 0) * 1.3 // улицы длиннее прямой
  const minutes = Math.round((dist / 4.5) * 60 / 5) * 5
  const parks = data.organizations.filter((o) => o.category === 'park')
  const sights = data.organizations.filter((o) => o.category === 'sight')
  const museums = data.organizations.filter((o) => o.id.includes('museum'))
  const checked = [...parks, ...sights].map((o) => o.checkedAt).sort().pop() ?? ''
  const sketch = <RouteSketch count={walk.length} label={walk.map((o) => L(o.name)).join(' → ')} />

  return (
    <div className="wrap page-pad">
      <p className="kicker">{L({ ru: 'Город', kk: 'Қала' })}</p>
      <h1 className="h2">{L({ ru: 'Семей: парки, места и прогулки', kk: 'Семей: саябақтар, орындар және серуен' })}</h1>
      <p className="sub">{L({
        ru: 'Куда сходить после уроков и на выходных. У каждого места — что там посмотреть, какие профессии рядом и как добраться. Факты — из Википедии и OpenStreetMap, ссылки в карточке места.',
        kk: 'Сабақтан кейін және демалыста қайда баруға болады. Әр орында — не көруге болады, қандай мамандықтар бар және қалай жетуге болады. Деректер — Уикипедия мен OpenStreetMap-тан, сілтемелер орын карточкасында.',
      })}</p>

      <section className="section">
        <h2 className="h3">{L({ ru: 'Прогулка по центру', kk: 'Орталық бойынша серуен' })}</h2>
        <p className="note">{L({ ru: `${walk.length} остановок, около ${dist.toFixed(1).replace('.', ',')} км пешком — примерно ${minutes} минут без остановок.`, kk: `${walk.length} аялдама, жаяу шамамен ${dist.toFixed(1).replace('.', ',')} км — аялдамасыз шамамен ${minutes} минут.` })}</p>
        <div className="route-layout">
          <div className="route-map">
            {mapWanted ? (
              <ErrorBoundary fallback={<div className="map-placeholder">{sketch}</div>}>
                <Suspense fallback={<div className="map-placeholder">{sketch}</div>}>
                  <RouteMap orgs={walk} lang={lang} tilesFailedText={L({ ru: 'Подложка карты не загрузилась, точки остаются.', kk: 'Карта негізі жүктелмеді, нүктелер қалады.' })} />
                </Suspense>
              </ErrorBoundary>
            ) : (
              <div className="map-placeholder">
                {sketch}
                <button type="button" className="btn small" onClick={() => setMapWanted(true)}>{L({ ru: 'Загрузить карту', kk: 'Картаны жүктеу' })}</button>
              </div>
            )}
          </div>
          <div>
            <ol className="stops">
              {walk.map((o, i) => (
                <li key={o.id}>
                  <span className="stop-n" aria-hidden="true">{i + 1}</span>
                  <div>
                    <Link className="stop-name" to={`/organizations/${o.id}`}>{L(o.name)}</Link>
                    <p className="stop-meta">{L(o.address)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Directions points={walk.map((o) => ({ lat: o.lat, lng: o.lng }))} mode="walk" title={L({ ru: 'Открыть прогулку в картах', kk: 'Серуенді картада ашу' })} />
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="h3">{L({ ru: 'Парки и отдых у Иртыша', kk: 'Саябақтар және Ертіс жағасында демалыс' })}</h2>
        <div className="grid">{parks.map((o) => <PlaceCard key={o.id} o={o} />)}</div>
      </section>

      <section className="section">
        <h2 className="h3">{L({ ru: 'Достопримечательности', kk: 'Көрікті жерлер' })}</h2>
        <div className="grid">{sights.map((o) => <PlaceCard key={o.id} o={o} />)}</div>
      </section>

      <section className="section">
        <h2 className="h3">{L({ ru: 'Музеи', kk: 'Мұражайлар' })}</h2>
        <p className="note">{L({ ru: 'В музеях работают экскурсоводы, реставраторы, дизайнеры выставок — спроси о них на месте.', kk: 'Мұражайларда экскурсоводтар, реставраторлар, көрме дизайнерлері жұмыс істейді — олар туралы орнында сұра.' })}</p>
        <div className="grid">{museums.map((o) => <PlaceCard key={o.id} o={o} />)}</div>
      </section>

      <p className="note" style={{ marginTop: 24 }}>{L({ ru: `Данные о местах сверены ${fmtDate(checked)}. Часы работы и цены билетов меняются — уточняй на месте или в 2GIS.`, kk: `Орындар туралы деректер ${fmtDate(checked)} салыстырылды. Жұмыс уақыты мен билет бағасы өзгереді — орнында немесе 2GIS-тен нақтыла.` })}</p>
    </div>
  )
}
