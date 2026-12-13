import { Suspense, useMemo, useState } from 'react'
import { lazyRetry } from '../lib/recover'
import { Link, useSearchParams } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { isConstrainedNetwork } from '../lib/net'
import { LITE } from '../lib/device'
import { DataBar } from '../components/DataBar'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { OrgDetails } from '../components/OrgDetails'
import { OrgFilters, useOrgFilter } from '../components/OrgFilters'

// Leaflet грузится отдельным файлом, только когда нужна карта
const LeafletMap = lazyRetry(() => import('../components/LeafletMap'))

export default function MapPage() {
  const { t, L, lang } = useLang()
  const { data } = useData()
  const [params, setParams] = useSearchParams()
  const { filtered, cat, setCat, q, setQ } = useOrgFilter(data.organizations)
  const [mapWanted, setMapWanted] = useState(() => !LITE && !isConstrainedNetwork())
  const selectedId = params.get('org')
  const selected = useMemo(() => data.organizations.find((o) => o.id === selectedId), [data.organizations, selectedId])

  const select = (id: string | null) => {
    const next = new URLSearchParams(params)
    if (id) next.set('org', id); else next.delete('org')
    setParams(next, { replace: true })
  }

  const colorOf = (id: string) => data.categories.find((c) => c.id === id)?.color ?? 'var(--river)'

  const placeholder = (text: string, withButton: boolean) => (
    <div className="map-placeholder">
      <p style={{ margin: 0 }}>{text}</p>
      {withButton && <button className="btn small" type="button" onClick={() => setMapWanted(true)}>{t('loadMap')}</button>}
    </div>
  )

  return (
    <div className="wrap">
      <div style={{ paddingTop: 24 }}>
        <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 className="h2">{t('mapTitle')}</h1>
          <Link className="btn small ghost" to={`/organizations${cat ? `?cat=${cat}` : ''}`}>{t('showList')}</Link>
        </div>
        <DataBar />
        <OrgFilters categories={data.categories} cat={cat} setCat={setCat} q={q} setQ={setQ} count={filtered.length} />
      </div>

      <div className="mapwrap">
        <div className="map">
          {mapWanted ? (
            <ErrorBoundary fallback={placeholder(t('mapFailed'), false)}>
              <Suspense fallback={placeholder(t('mapLoading'), false)}>
                <LeafletMap
                  orgs={filtered}
                  categories={data.categories}
                  selectedId={selectedId}
                  onSelect={(id) => select(id)}
                  lang={lang}
                  tilesFailedText={t('tilesFailed')}
                />
              </Suspense>
            </ErrorBoundary>
          ) : placeholder(LITE ? t('mapLite') : t('mapSlow'), true)}
        </div>

        <aside className="side" aria-label={t('listTitle')}>
          {selected && (
            <div className="panel">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="kicker">{t('details')}</span>
                <button className="link-btn" type="button" onClick={() => select(null)}>{t('close')} ✕</button>
              </div>
              <OrgDetails org={selected} />
              <Link className="btn small ghost" style={{ marginTop: 14 }} to={`/organizations/${selected.id}`}>{t('details')}</Link>
            </div>
          )}
          {filtered.length === 0 && <p className="note">{t('noResults')}</p>}
          {filtered.map((o) => (
            <button key={o.id} type="button" className="orgitem" aria-current={o.id === selectedId} onClick={() => select(o.id)}>
              <span className="dot" style={{ background: colorOf(o.category) }} />
              <span>
                <strong>{L(o.name)}</strong>
                <span className="addr">{L(o.address)}</span>
              </span>
            </button>
          ))}
        </aside>
      </div>
    </div>
  )
}
