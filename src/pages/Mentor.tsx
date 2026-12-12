import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Chat } from '../mentor/Chat'

/** Полноэкранный разговор с Ертісом. /mentor?ask=… сразу задаёт вопрос (ссылки с главной). */
export default function Mentor() {
  const [params, setParams] = useSearchParams()
  // Вопрос из адреса берём один раз и убираем из адреса, чтобы обновление страницы не задавало его снова
  const [ask] = useState(() => (params.get('ask') || '').slice(0, 300) || undefined)
  if (params.has('ask')) {
    queueMicrotask(() => {
      const next = new URLSearchParams(params)
      next.delete('ask')
      setParams(next, { replace: true })
    })
  }
  return (
    <div className="mentor-page">
      <Chat ask={ask} autoFocus={!ask} />
    </div>
  )
}
