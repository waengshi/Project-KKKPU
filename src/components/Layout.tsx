import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useLang } from '../i18n/LangContext'
import { AUTO_LITE, LITE, canAnimate, setLite } from '../lib/device'

// Плавная смена страниц (View Transitions) — только там, где устройство тянет анимацию
const MOTION = canAnimate()
import { ChatIcon, CityIcon, HomeIcon, JobIcon, RouteIcon } from './Icons'
import { ErrorBoundary } from './ErrorBoundary'
import { MentorDock } from './MentorDock'

export function Layout() {
  const { t, lang, setLang } = useLang()
  const { pathname } = useLocation()
  const chatPage = pathname.startsWith('/mentor')

  // Новая страница — наверх
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  // Нижняя панель на телефоне: пять главных разделов
  const tabs = [
    { to: '/', label: t('navHome'), icon: <HomeIcon />, end: true },
    { to: '/mentor', label: t('navMentor'), icon: <ChatIcon /> },
    { to: '/paths', label: t('navPathsShort'), icon: <RouteIcon /> },
    { to: '/city', label: t('navCity'), icon: <CityIcon /> },
    { to: '/jobs', label: t('navJobs'), icon: <JobIcon /> },
  ]
  const nav = [
    { to: '/mentor', label: t('navMentor') },
    { to: '/paths', label: t('navPaths') },
    { to: '/city', label: t('navCity') },
    { to: '/jobs', label: t('navJobs') },
    { to: '/map', label: t('navMap') },
  ]

  return (
    <div className={'app' + (chatPage ? ' app-chat' : '')}>
      <a className="skip-link" href="#main">{t('skip')}</a>
      <header className="site-header">
        <div className="wrap">
          <NavLink to="/" className="brand" aria-label="YouthEra Семей">
            <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M2 9c4-3 7 3 11 0s7-3 11 0M2 16c4-3 7 3 11 0s7-3 11 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            <span>YouthEra<span className="brand-city"> · Семей</span></span>
          </NavLink>
          <nav className="nav" aria-label={t('menu')}>
            {nav.map((n) => <NavLink key={n.to} to={n.to} viewTransition={MOTION}>{n.label}</NavLink>)}
            <NavLink to="/sources" viewTransition={MOTION}>{t('navSources')}</NavLink>
          </nav>
          <div className="lang" role="group" aria-label="Язык / Тіл">
            <button type="button" aria-pressed={lang === 'kk'} onClick={() => setLang('kk')}>Қаз</button>
            <button type="button" aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>Рус</button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <div className="page-in"><Outlet /></div>
        </ErrorBoundary>
      </main>

      {!chatPage && (
        <footer className="site-footer">
          <div className="orn" aria-hidden="true" />
          <div className="wrap">
            <span>{t('footerNote')}</span>
            <span>
              <NavLink to="/organizations">{t('navList')}</NavLink> · <NavLink to="/map">{t('navMap')}</NavLink> · <NavLink to="/sources">{t('navSources')}</NavLink> · {t('footerMap')}
            </span>
            <button type="button" className="link-btn lite-toggle" onClick={() => setLite(!LITE)} title={AUTO_LITE ? 'auto' : undefined}>
              {LITE ? t('liteOn') : t('liteOff')}
            </button>
          </div>
        </footer>
      )}

      <MentorDock />

      <nav className="tabbar" aria-label={t('menu')}>
        {tabs.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} viewTransition={MOTION}>{n.icon}<span>{n.label}</span></NavLink>
        ))}
      </nav>
    </div>
  )
}
