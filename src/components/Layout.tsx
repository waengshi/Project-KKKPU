import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useLang } from '../i18n/LangContext'
import { HomeIcon, MapIcon, PinIcon, QuizIcon, RouteIcon } from './Icons'
import { ErrorBoundary } from './ErrorBoundary'

export function Layout() {
  const { t, lang, setLang } = useLang()
  const { pathname } = useLocation()

  // Новая страница — наверх и фокус на содержимое (для экранных читалок)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const nav = [
    { to: '/', label: t('navHome'), icon: <HomeIcon />, end: true },
    { to: '/test', label: t('navTest'), icon: <QuizIcon /> },
    { to: '/map', label: t('navMap'), icon: <MapIcon /> },
    { to: '/paths', label: t('navPaths'), icon: <RouteIcon /> },
  ]

  return (
    <>
      <a className="skip-link" href="#main">{t('skip')}</a>
      <header className="site-header">
        <div className="wrap">
          <NavLink to="/" className="brand" aria-label="YouthEra Семей">
            <PinIcon color="#35E0F2" />
            <span>YOUTH<b>ERA</b> · {lang === 'kk' ? 'СЕМЕЙ' : 'СЕМЕЙ'}</span>
          </NavLink>
          <nav className="nav" aria-label={t('menu')}>
            {nav.map((n) => <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>)}
            <NavLink to="/organizations">{t('navList')}</NavLink>
            <NavLink to="/sources">{t('navSources')}</NavLink>
          </nav>
          <div className="lang" role="group" aria-label="Язык / Тіл">
            <button type="button" aria-pressed={lang === 'kk'} onClick={() => setLang('kk')}>Қаз</button>
            <button type="button" aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>Рус</button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <span>{t('footerNote')}</span>
          <span>
            <NavLink to="/organizations">{t('navList')}</NavLink> · <NavLink to="/sources">{t('navSources')}</NavLink> · {t('footerMap')}
          </span>
        </div>
      </footer>

      <nav className="tabbar" aria-label={t('menu')}>
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>{n.icon}<span>{n.label}</span></NavLink>
        ))}
      </nav>
    </>
  )
}
