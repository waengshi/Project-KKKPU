import { useEffect, useState } from 'react'
import { useData } from '../lib/DataContext'
import { fmtDate, useLang } from '../i18n/LangContext'
import { BUNDLED_CHECKED_AT } from '../data'

/** Полоса «откуда данные и когда обновлены». Показывается на страницах с данными. */
export function DataBar() {
  const { origin, updatedAt, loading, error, reload, configured } = useData()
  const { t } = useLang()
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  const label = origin === 'live' ? t('dataLive') : origin === 'cache' ? t('dataCache') : t('dataBundled')
  const when = origin === 'bundled' ? t('dataChecked', { d: fmtDate(updatedAt) }) : t('dataUpdated', { d: fmtDate(updatedAt) })

  return (
    <div className="databar" role="status" aria-live="polite">
      <span className={'pill ' + (origin === 'live' ? 'live' : error ? 'warn' : '')}>
        <span className="dot" style={{ background: origin === 'live' ? 'var(--green)' : error ? 'var(--amber)' : 'var(--muted)' }} />
        {label}
      </span>
      <span>{when}</span>
      {loading && <span>{t('dataLoading')}</span>}
      {!online && <span className="err">{t('dataOffline')}</span>}
      {online && error && configured && (
        <>
          <span className="err">{t('dataFallback', { d: fmtDate(origin === 'cache' ? updatedAt : BUNDLED_CHECKED_AT) })}</span>
          <button type="button" onClick={reload}>{t('dataRetry')}</button>
        </>
      )}
    </div>
  )
}
