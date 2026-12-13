import { Link } from 'react-router-dom'
import { fmtDate, useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import type { Organization } from '../lib/types'
import { StatusBadge } from './Status'
import { ExtIcon } from './Icons'
import { Directions } from './Directions'

const tel = (p: string) => 'tel:' + p.replace(/[^\d+]/g, '')

/** Карточка организации: адрес, официальные контакты, источники, переход к маршрутам */
export function OrgDetails({ org, headingLevel = 2 }: { org: Organization; headingLevel?: 1 | 2 }) {
  const { t, L } = useLang()
  const { data } = useData()
  const cat = data.categories.find((c) => c.id === org.category)
  const paths = data.paths.filter((p) => org.paths.includes(p.id))
  const Heading = headingLevel === 1 ? 'h1' : 'h2'
  const hasContacts = Boolean(org.website || org.phone || org.email)
  const isPlace = org.category === 'park' || org.category === 'sight'

  return (
    <div>
      <div className="row" style={{ alignItems: 'center', gap: 8 }}>
        {cat && <span className="tag"><span className="dot" style={{ background: cat.color }} />{L(cat.name)}</span>}
        <StatusBadge status={org.status} />
      </div>
      <Heading className={headingLevel === 1 ? 'h2' : 'h3'} style={{ marginTop: 10 }}>{L(org.name)}</Heading>
      <p className="dtext">{L(org.about)}</p>

      <dl className="kv">
        <dt>{t('address')}</dt><dd>{L(org.address)}</dd>
        {org.minAge ? (<><dt>{t('age')}</dt><dd>{t('fromAge', { n: org.minAge })}</dd></>) : null}
        <dt>{t('checked')}</dt><dd>{fmtDate(org.checkedAt)}</dd>
      </dl>

      <Directions points={[{ lat: org.lat, lng: org.lng }]} />

      {!isPlace && <div className="label" style={{ marginTop: 18 }}>{t('officialContacts')}</div>}
      {isPlace ? null : hasContacts ? (
        <dl className="kv" style={{ marginTop: 0 }}>
          {org.website && (<><dt>{t('website')}</dt><dd><a href={org.website} target="_blank" rel="noopener noreferrer">{org.website.replace(/^https?:\/\//, '').replace(/\/$/, '')} <ExtIcon /></a></dd></>)}
          {org.phone && (<><dt>{t('phone')}</dt><dd><a href={tel(org.phone)}>{org.phone}</a></dd></>)}
          {org.email && (<><dt>{t('email')}</dt><dd><a href={'mailto:' + org.email}>{org.email}</a></dd></>)}
        </dl>
      ) : (
        <p className="note" style={{ marginTop: 0 }}>{t('noContacts')}</p>
      )}

      {paths.length > 0 && (
        <>
          <div className="label" style={{ marginTop: 18 }}>{t('route')}</div>
          <div className="row">
            {paths.map((p) => (
              <Link key={p.id} className="btn small ghost" to={`/paths/${p.id}`} style={{ borderColor: p.color, color: p.color }}>
                {L(p.name)}
              </Link>
            ))}
          </div>
        </>
      )}

      <div className="label" style={{ marginTop: 18 }}>{t('sources')}</div>
      <ul className="srclist">
        {org.sources.map((s) => (
          <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label} <ExtIcon /></a></li>
        ))}
      </ul>
    </div>
  )
}
