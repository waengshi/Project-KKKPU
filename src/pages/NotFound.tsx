import { Link } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'

export default function NotFound() {
  const { t } = useLang()
  return (
    <div className="wrap narrow" style={{ padding: '56px 20px' }}>
      <div className="kicker">404</div>
      <h1 className="h2" style={{ marginTop: 8 }}>{t('notFound')}</h1>
      <div className="row" style={{ marginTop: 20 }}>
        <Link className="btn" to="/">{t('toHome')}</Link>
        <Link className="btn ghost" to="/map">{t('navMap')}</Link>
      </div>
    </div>
  )
}
