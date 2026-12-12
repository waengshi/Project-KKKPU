/**
 * Лёгкий режим для слабых телефонов и медленного интернета.
 * Включается сам, если браузер сообщает: экономия трафика, 2G/3G, ≤ 2 ГБ памяти,
 * ≤ 2 ядра или ≤ 4 ГБ при ≤ 4 ядрах. Можно включить или выключить вручную (кнопка в подвале,
 * ?lite=1 / ?lite=0 в адресе) — выбор запоминается.
 * В лёгком режиме: без анимаций и размытия, карта грузится по кнопке, сначала список.
 */
type Nav = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number }

const KEY = 'youthera:lite'

export function detectLite(n: Nav = navigator as Nav): boolean {
  const c = n.connection
  if (c?.saveData) return true
  if (c?.effectiveType && ['slow-2g', '2g', '3g'].includes(c.effectiveType)) return true
  const mem = n.deviceMemory
  const cpu = n.hardwareConcurrency
  if (mem && mem <= 2) return true
  if (cpu && cpu <= 2) return true
  if (mem && cpu && mem <= 4 && cpu <= 4) return true
  return false
}

function readOverride(): boolean | null {
  try {
    const q = new URLSearchParams(location.search).get('lite')
    if (q === '1' || q === '0') localStorage.setItem(KEY, q)
    const v = localStorage.getItem(KEY)
    return v === '1' ? true : v === '0' ? false : null
  } catch {
    return null
  }
}

const override = typeof window === 'undefined' ? null : readOverride()
export const AUTO_LITE = typeof navigator === 'undefined' ? false : detectLite()
export const LITE: boolean = override ?? AUTO_LITE

export function setLite(on: boolean) {
  try { localStorage.setItem(KEY, on ? '1' : '0') } catch { /* не критично */ }
  location.reload()
}

/** Анимации только на нормальных устройствах и без «уменьшить движение» */
export const canAnimate = () =>
  !LITE && typeof matchMedia !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches
