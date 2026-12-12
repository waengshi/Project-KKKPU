import { Link } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { useReveal } from '../lib/useReveal'
import { ChevIcon } from '../components/Icons'

export default function Paths() {
  const { t, L } = useLang()
  const { data } = useData()
  const scope = useReveal<HTMLDivElement>()
  return (
    <div className="wrap" ref={scope}>
      <div className="pathhead">
        <h1 className="h2" data-reveal>{t('pathsTitle')}</h1>
        <p className="sub" data-reveal>{t('pathsSub')}</p>
      </div>
      <div className="grid" style={{ marginTop: 12 }}>
        {data.paths.map((p) => {
          const places = data.organizations.filter((o) => o.paths.includes(p.id)).length
          return (
            <Link key={p.id} to={`/paths/${p.id}`} className="card-link" data-reveal>
              <article className="card" style={{ borderTop: `4px solid ${p.color}`, height: '100%' }}>
                <div className="dhead"><h2 className="dname">{L(p.name)}</h2><ChevIcon /></div>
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
        <Link className="btn" to="/test">{t('heroCta')}</Link>
      </div>
    </div>
  )
}
