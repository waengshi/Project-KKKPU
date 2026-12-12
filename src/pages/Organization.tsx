import { Link, useParams } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { OrgDetails } from '../components/OrgDetails'
import { DataBar } from '../components/DataBar'
import { BackIcon } from '../components/Icons'
import NotFound from './NotFound'

export default function Organization() {
  const { id } = useParams()
  const { t } = useLang()
  const { data, loading } = useData()
  const org = data.organizations.find((o) => o.id === id)

  if (!org) return loading ? <div className="wrap"><div className="skeleton" style={{ marginTop: 32, minHeight: 240 }} /></div> : <NotFound />

  return (
    <div className="wrap narrow" style={{ paddingTop: 20 }}>
      <Link to="/organizations" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, paddingLeft: 0, textDecoration: 'none' }}>
        <BackIcon size={18} /> {t('listTitle')}
      </Link>
      <DataBar />
      <div className="card" style={{ marginTop: 8 }}>
        <OrgDetails org={org} headingLevel={1} />
        <div className="row" style={{ marginTop: 18 }}>
          <Link className="btn small" to={`/map?org=${org.id}`}>{t('seeOnMap')}</Link>
          <a className="btn small ghost" href={`https://www.openstreetmap.org/?mlat=${org.lat}&mlon=${org.lng}#map=17/${org.lat}/${org.lng}`} target="_blank" rel="noopener noreferrer">{t('openOsm')}</a>
        </div>
      </div>
    </div>
  )
}
