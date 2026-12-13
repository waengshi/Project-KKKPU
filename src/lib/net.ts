/** Обещание с ограничением по времени: после ms мс отменяет запрос и бросает ошибку 'timeout' */
export async function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), ms)
  try {
    return await run(ctrl.signal)
  } catch (e) {
    if (ctrl.signal.aborted) throw new Error('timeout')
    throw e
  } finally {
    clearTimeout(timer)
  }
}

interface CacheEntry<T> {
  savedAt: string
  value: T
}

/** Кэш в localStorage. Ошибки хранилища (приватный режим, переполнение) не ломают сайт. */
export const cache = {
  get<T>(key: string): CacheEntry<T> | null {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as CacheEntry<T>) : null
    } catch {
      return null
    }
  },
  remove(key: string) {
    try { localStorage.removeItem(key) } catch { /* не критично */ }
  },
  set<T>(key: string, value: T) {
    try {
      localStorage.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), value }))
    } catch {
      /* хранилище недоступно — не критично */
    }
  },
}

/** Медленное соединение или режим экономии трафика: карту не грузим сами */
export function isConstrainedNetwork(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (!c) return false
  return Boolean(c.saveData) || c.effectiveType === 'slow-2g' || c.effectiveType === '2g'
}
