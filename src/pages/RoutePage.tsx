import { Suspense, useMemo, useState } from 'react'
import { lazyRetry } from '../lib/recover'
import { Link, useSearchParams } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { LITE } from '../lib/device'
import { isConstrainedNetwork } from '../lib/net'
import type { Organization, PathId } from '../lib/types'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { RouteActions, RouteSketch, StepList, StopList, useUI } from '../mentor/parts'

const RouteMap = lazyRetry(() => import('../components/RouteMap'))

/** Маршрут по ссылке: /route?p=tech&s=id1,id2,id3 — им можно поделиться, данных о школьнике в адресе нет */
export default function RoutePage() {
  const { t, L, lang } = useLang()
  const ui = useUI()
  const { data } = useData()
  const [params] = useSearchParams()
  const [mapWanted, setMapWanted] = useState(() => !LITE && !isConstrainedNetwork())
  const pathId = params.get('p') as PathId | null
  const path = data.paths.find((p) => p.id === pathId)
  const orgs = useMemo(
    () => (params.get('s') || '').split(',').map((id) => data.organizations.find((o) => o.id === id)).filter(Boolean).slice(0, 3) as Organization[],
    [params, data.organizations],
  )

  if (!path || !orgs.length) {
    return (
      <div className="wrap narrow page-pad">
        <h1 className="h2">{t('routeEmpty')}</h1>
        <p className="sub">{t('routeEmptyD')}</p>
        <div className="row" style={{ marginTop: 20 }}><Link className="btn" to="/mentor">{t('heroCta')}</Link></div>
      </div>
    )
  }

  const sketch = <RouteSketch count={orgs.length} label={`${ui.routeTitle}: ${orgs.map((o) => L(o.name)).join(', ')}`} />

  return (
    <div className="wrap page-pad">
      <p className="kicker">{ui.routeTitle}</p>
      <h1 className="h2">{L(path.name)}</h1>
      <div className="route-layout">
        <div className="route-map">
          {mapWanted ? (
            <ErrorBoundary fallback={<div className="map-placeholder">{sketch}<p>{t('mapFailed')}</p></div>}>
              <Suspense fallback={<div className="map-placeholder">{sketch}<p>{t('mapLoading')}</p></div>}>
                <RouteMap orgs={orgs} lang={lang} tilesFailedText={t('tilesFailed')} />
              </Suspense>
            </ErrorBoundary>
          ) : (
            <div className="map-placeholder">
              {sketch}
              <p>{t('mapLite')}</p>
              <button type="button" className="btn small" onClick={() => setMapWanted(true)}>{t('loadMap')}</button>
            </div>
          )}
        </div>
        <div>
          <div className="att-sub">{ui.places}</div>
          <StopList orgs={orgs} />
          <div className="att-sub">{ui.steps}</div>
          <StepList path={path.id} />
          <RouteActions path={path.id} stops={orgs.map((o) => o.id)} mapLink={false} />
          <Link className="link-btn" to="/mentor" style={{ marginTop: 12, display: 'inline-flex' }}>{t('routeTalk')} →</Link>
        </div>
      </div>
    </div>
  )
}
