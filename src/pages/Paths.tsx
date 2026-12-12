import { Link } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { ChevIcon } from '../components/Icons'

export default function Paths() {
  const { t, L } = useLang()
  const { data } = useData()
  return (
    <div className="wrap">
      <div className="pathhead">
        <h1 className="h2">{t('pathsTitle')}</h1>
        <p className="sub">{t('pathsSub')}</p>
      </div>
      <div className="grid" style={{ marginTop: 12 }}>
        {data.paths.map((p) => {
          const places = data.organizations.filter((o) => o.paths.includes(p.id)).length
          return (
            <Link key={p.id} to={`/paths/${p.id}`} className="card-link">
              <article className="card" style={{ height: '100%', ['--pc' as string]: `var(--p-${p.id})` }}>
                <div className="dhead"><h2 className="dname"><span className="pc-mark" aria-hidden="true" />{L(p.name)}</h2><ChevIcon /></div>
                <p className="dtext">{L(p.summary)}</p>
                <div className="tags">
                  <span className="tag">{t('missions')}: {p.missions.length}</span>
                  <span className="tag cyan">{t('places')}: {places}</span>
                </div>
              </article>
            </Link>
          )
        })}
      </div>
      <div className="row" style={{ marginTop: 24 }}>
        <Link className="btn" to="/mentor">{t('heroCta')}</Link>
      </div>
    </div>
  )
}
