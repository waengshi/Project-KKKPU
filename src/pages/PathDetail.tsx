import { Link, useParams } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { useReveal } from '../lib/useReveal'
import { StatusBadge } from '../components/Status'
import { BackIcon, ExtIcon } from '../components/Icons'
import { DataBar } from '../components/DataBar'
import NotFound from './NotFound'

export default function PathDetail() {
  const { id } = useParams()
  const { t, L, lang } = useLang()
  const { data } = useData()
  const path = data.paths.find((p) => p.id === id)
  const scope = useReveal<HTMLDivElement>([id])
  if (!path) return <NotFound />

  const places = data.organizations.filter((o) => o.paths.includes(path.id))
  const opps = data.opportunities.filter((o) => o.path === path.id).sort((a, b) => Number(a.status === 'demo') - Number(b.status === 'demo') || a.minAge - b.minAge)
  const catColor = (c: string) => data.categories.find((x) => x.id === c)?.color ?? 'var(--cyan)'
  // Обычная ссылка на поиск hh.kz по Семею (area=185 в справочнике hh). Вакансии не копируются.
  const hh = `https://hh.kz/search/vacancy?area=185&text=${encodeURIComponent(path.hhQuery[lang] || path.hhQuery.ru)}`
  const cost = (c: string) => (c === 'free' ? t('free') : c === 'paid' ? t('paid') : t('unknownCost'))

  return (
    <div className="wrap" ref={scope}>
      <div className="pathhead">
        <Link to="/paths" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, paddingLeft: 0, textDecoration: 'none' }}><BackIcon size={18} /> {t('pathsTitle')}</Link>
        <h1 className="h1" style={{ marginTop: 8, color: path.color }} data-reveal>{L(path.name)}</h1>
        <p className="sub" data-reveal>{L(path.summary)}</p>
        <DataBar />
      </div>

      <div className="two">
        <section>
          <div className="label">{t('missions')}</div>
          <div className="stack">
            {path.missions.map((m, i) => (
              <div className="mission" key={m.id} data-reveal>
                <div className="num" style={{ background: path.color }}>{i + 1}</div>
                <div>
                  <div className="stitle" style={{ marginTop: 0 }}>{L(m.title)}</div>
                  <p className="sdesc">{L(m.description)}</p>
                  <div className="tags"><span className="tag">{t('hoursWeek', { n: m.hours })}</span><span className="tag cyan">{t('fromAge', { n: m.minAge })}</span></div>
                </div>
              </div>
            ))}
          </div>

          <div className="label">{t('skills')}</div>
          <ul className="clean ticks">{path.skills.map((s, i) => <li key={i}>{L(s)}</li>)}</ul>

          <div className="label">{t('vacancies')}</div>
          <div className="stack">
            <a className="btn small ghost" href={hh} target="_blank" rel="noopener noreferrer">{t('hhLink')} <ExtIcon /></a>
            <a className="btn small ghost" href="https://www.enbek.kz/ru" target="_blank" rel="noopener noreferrer">{t('enbekLink')} <ExtIcon /></a>
          </div>
          <p className="note">{t('vacNote')}</p>
        </section>

        <section>
          <div className="label">{t('opportunities')}</div>
          <div className="stack">
            {opps.map((o) => (
              <div className="card" key={o.id} data-reveal style={{ padding: 14 }}>
                <div className="stitle" style={{ marginTop: 0 }}>{L(o.title)}</div>
                {o.description && <p className="sdesc">{L(o.description)}</p>}
                <div className="tags">
                  <StatusBadge status={o.status} />
                  <span className="tag">{o.format === 'online' ? t('online') : t('offline')}</span>
                  <span className="tag">{cost(o.cost)}</span>
                  <span className="tag cyan">{t('fromAge', { n: o.minAge })}</span>
                  {o.url && <a className="tag cyan" href={o.url} target="_blank" rel="noopener noreferrer">{t('openLink')} ↗</a>}
                  {o.organizationId && <Link className="tag cyan" to={`/map?org=${o.organizationId}`}>{t('seeOnMap')}</Link>}
                  {!o.organizationId && o.category && <Link className="tag" to={`/map?cat=${o.category}`}>{t('whereOnMap')}</Link>}
                </div>
              </div>
            ))}
          </div>

          <div className="label">{t('places')}</div>
          <div className="stack">
            {places.map((o) => (
              <Link key={o.id} to={`/organizations/${o.id}`} className="orgitem" style={{ textDecoration: 'none', color: 'inherit' }}>
                <span className="dot" style={{ background: catColor(o.category) }} />
                <span><strong>{L(o.name)}</strong><span className="addr">{L(o.address)}</span></span>
              </Link>
            ))}
          </div>
          <Link className="btn small" style={{ marginTop: 14 }} to={`/map?cat=${path.categories[0]}`}>{t('seeOnMap')}</Link>
        </section>
      </div>
    </div>
  )
}
