import { Component, StrictMode, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { LITE } from './lib/device'
import { clearAppCaches, installChunkRecovery, reloadOnce } from './lib/recover'
import './styles/global.css'
import App from './App'

// Лёгкий режим: без анимаций, карта по кнопке, системные шрифты вместо загружаемых (см. lib/device.ts)
document.documentElement.classList.toggle('lite', LITE)
if (!LITE) {
  const font = document.createElement('link')
  font.rel = 'stylesheet'
  font.href = 'https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;600&family=Literata:wght@600&display=swap'
  document.head.appendChild(font)
}
installChunkRecovery()

declare global {
  interface Window { __youtheraReady?: () => void }
}

/** Сообщает страховочному скрипту public/boot.js, что приложение запустилось */
function Ready() {
  useEffect(() => { window.__youtheraReady?.() }, [])
  return null
}

const isKk = () => { try { return localStorage.getItem('youthera:lang') === 'kk' } catch { return false } }

/**
 * Последний рубеж: ошибка в любом месте приложения не оставляет пустую страницу.
 * Первый раз — тихо чистим сохранённые копии и перезагружаемся (обычно этого хватает),
 * если ошибка повторилась сразу — показываем экран с кнопками.
 */
class RootBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[app] приложение упало:', error, info.componentStack)
    clearAppCaches()
    reloadOnce()
  }
  render() {
    if (!this.state.failed) return this.props.children
    const kk = isKk()
    return (
      <div className="wrap narrow" role="alert" style={{ padding: '48px 20px' }}>
        <h1 className="h2">{kk ? 'Бірдеңе дұрыс болмады' : 'Что-то пошло не так'}</h1>
        <p className="sub">{kk ? 'Бетті жаңартып көр. Көмектеспесе — сақталған деректерді тазалап, қайта аш.' : 'Попробуй обновить страницу. Не помогло — сбрось сохранённые данные и открой заново.'}</p>
        <div className="row" style={{ marginTop: 20 }}>
          <button className="btn small" type="button" onClick={() => location.reload()}>{kk ? 'Жаңарту' : 'Обновить'}</button>
          <button className="btn small ghost" type="button" onClick={() => { clearAppCaches(); location.href = '/?lite=1' }}>{kk ? 'Тазалап, жеңіл нұсқаны ашу' : 'Сбросить и открыть лёгкую версию'}</button>
        </div>
      </div>
    )
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootBoundary>
      <App />
      <Ready />
    </RootBoundary>
  </StrictMode>,
)
