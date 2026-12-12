import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props { children: ReactNode; fallback?: ReactNode }
interface State { failed: boolean }

/** Ошибка в одном блоке не роняет весь сайт: показываем понятное сообщение и ссылку на главную */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ui] ошибка в компоненте:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    if (this.props.fallback) return this.props.fallback
    return (
      <div className="wrap narrow" style={{ padding: '48px 20px' }}>
        <h1 className="h2">Что-то пошло не так · Қате шықты</h1>
        <p className="sub">Попробуйте обновить страницу. / Бетті жаңартып көріңіз.</p>
        <div className="row" style={{ marginTop: 20 }}>
          <button className="btn small" type="button" onClick={() => location.reload()}>Обновить · Жаңарту</button>
          <a className="btn small ghost" href="/">На главную · Басты бет</a>
        </div>
      </div>
    )
  }
}
