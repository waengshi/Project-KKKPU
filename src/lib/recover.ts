/**
 * Самовосстановление вместо «белого экрана».
 * - Файл раздела не загрузился (обрыв сети, сайт обновился, пока вкладка была открыта):
 *   пробуем ещё раз, затем один раз перезагружаем страницу.
 * - Сломалась сохранённая копия данных: удаляем её, сайт работает на встроенной.
 * Перезагрузка — не чаще раза в 30 секунд, чтобы не уйти в бесконечный цикл.
 */
import { lazy, type ComponentType } from 'react'

const RELOAD_KEY = 'youthera:reloaded-at'

/** Перезагрузить страницу, если этого не делали последние 30 секунд. true — перезагрузка началась */
export function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
    if (Date.now() - last < 30_000) return false
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    return false
  }
  location.reload()
  return true
}

/** Стереть сохранённые копии данных и разговора (они пересоздадутся сами) */
export function clearAppCaches() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('youthera:dataset')) localStorage.removeItem(k)
    for (const k of Object.keys(sessionStorage)) if (k.startsWith('youthera:mentor')) sessionStorage.removeItem(k)
  } catch { /* хранилище недоступно */ }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** import() с повтором: вторая попытка через секунду, потом — одна перезагрузка страницы */
export async function importWithRetry<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load()
  } catch (first) {
    await wait(1000)
    try {
      return await load()
    } catch {
      if (reloadOnce()) return new Promise<T>(() => { /* страница перезагружается */ })
      throw first
    }
  }
}

/** React.lazy с повтором загрузки */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyRetry<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() => importWithRetry(load))
}

/** Vite сообщает, что не смог подгрузить связанный файл: перезагружаемся один раз */
export function installChunkRecovery() {
  window.addEventListener('vite:preloadError', (e) => {
    if (reloadOnce()) e.preventDefault()
  })
}
