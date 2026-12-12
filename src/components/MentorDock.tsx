import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'

const Chat = lazy(() => import('../mentor/Chat').then((m) => ({ default: m.Chat })))

/** Кнопка «Спросить Ертіса» на всех страницах (на компьютере). На телефоне Ертіс — во вкладке внизу. */
export function MentorDock() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { lang } = useLang()
  const ui = lang === 'kk'
    ? { ask: 'Ертістен сұрау', title: 'Ертіс', loading: 'Ертіс ашылуда…' }
    : { ask: 'Спросить Ертіса', title: 'Ертіс', loading: 'Открываем Ертіса…' }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (pathname.startsWith('/mentor')) return null

  return (
    <>
      {!open && (
        <button type="button" className="dock-btn" onClick={() => setOpen(true)}>
          <svg width="26" height="26" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="currentColor" opacity=".14" /><path d="M6 14c5-4 9 4 13 0s8-3 11 1M6 21c5-4 9 4 13 0s8-3 11 1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          <span>{ui.ask}</span>
        </button>
      )}
      {open && (
        <div className="dock" role="dialog" aria-label={ui.title}>
          <Suspense fallback={<div className="dock-loading">{ui.loading}</div>}>
            <Chat compact onLeave={() => setOpen(false)} autoFocus />
          </Suspense>
        </div>
      )}
    </>
  )
}
