import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LITE } from './lib/device'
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
