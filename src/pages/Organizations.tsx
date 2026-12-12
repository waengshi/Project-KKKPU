import { Link } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { DataBar } from '../components/DataBar'
import { OrgFilters, useOrgFilter } from '../components/OrgFilters'
import { StatusBadge } from '../components/Status'
import { ChevIcon } from '../components/Icons'

/** Лёгкий список без карты — для слабых устройств и медленного интернета */
export default function Organizations() {
  const { t, L } = useLang()
  const { data } = useData()
  const { filtered, cat, setCat, q, setQ } = useOrgFilter(data.organizations)
  const catOf = (id: string) => data.categories.find((c) => c.id === id)

  return (
    <div className="wrap">
      <div style={{ paddingTop: 24 }}>
        <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 className="h2">{t('listTitle')}</h1>
          <Link className="btn small ghost" to={`/map${cat ? `?cat=${cat}` : ''}`}>{t('showMap')}</Link>
        </div>
        <DataBar />
        <OrgFilters categories={data.categories} cat={cat} setCat={setCat} q={q} setQ={setQ} count={filtered.length} />
      </div>
      {filtered.length === 0 && <p className="note">{t('noResults')}</p>}
      <div className="grid" style={{ marginTop: 16 }}>
        {filtered.map((o) => {
          const c = catOf(o.category)
          return (
            <Link key={o.id} to={`/organizations/${o.id}`} className="card-link">
              <article className="card" style={{ height: '100%' }}>
                <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                  {c && <span className="tag"><span className="dot" style={{ background: c.color }} />{L(c.name)}</span>}
                  <StatusBadge status={o.status} />
                </div>
                <div className="dhead" style={{ marginTop: 10 }}>
                  <h2 className="h3">{L(o.name)}</h2><ChevIcon />
                </div>
                <p className="note" style={{ marginTop: 6 }}>{L(o.address)}</p>
              </article>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
