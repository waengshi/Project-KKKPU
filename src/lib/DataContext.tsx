import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { bundledDataset, BUNDLED_CHECKED_AT } from '../data'
import { CACHE_KEY, fetchLiveDataset } from './dataService'
import { cache } from './net'
import { supabaseConfigured } from './supabase'
import type { Dataset, DatasetState } from './types'

interface DataApi extends DatasetState {
  reload: () => void
  configured: boolean
}

const DataContext = createContext<DataApi | null>(null)

/**
 * Полный ли набор данных. Сохранённая копия могла остаться от старой версии сайта или оборваться
 * при записи — с такой страницы рисовать нельзя (это и давало пустой экран).
 */
export function isDataset(d: unknown): d is Dataset {
  const x = d as Partial<Dataset> | null
  return Boolean(x)
    && Array.isArray(x!.categories) && x!.categories.length > 0
    && Array.isArray(x!.organizations) && x!.organizations.length > 0
    && Array.isArray(x!.paths) && x!.paths.length > 0
    && Array.isArray(x!.opportunities) && Array.isArray(x!.stats) && Array.isArray(x!.vacancies)
    && x!.organizations.every((o) => o && typeof o.id === 'string' && Number.isFinite(o.lat) && Number.isFinite(o.lng) && o.name && typeof o.name.ru === 'string')
    && x!.paths.every((p) => p && typeof p.id === 'string' && Array.isArray(p.missions) && Array.isArray(p.skills))
}

function initialState(): DatasetState {
  // Сначала показываем то, что есть сразу: сохранённую копию или встроенную. Пустого экрана не бывает.
  try {
    const cached = supabaseConfigured ? cache.get<{ data: Dataset; updatedAt: string }>(CACHE_KEY) : null
    if (cached && isDataset(cached.value?.data)) {
      return { data: cached.value.data, origin: 'cache', updatedAt: cached.value.updatedAt, loading: supabaseConfigured, error: null }
    }
    if (cached) cache.remove(CACHE_KEY) // испорченная копия — выбрасываем
  } catch { /* не удалось прочитать — берём встроенную */ }
  return { data: bundledDataset, origin: 'bundled', updatedAt: BUNDLED_CHECKED_AT, loading: supabaseConfigured, error: null }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DatasetState>(initialState)
  const reqId = useRef(0)

  const load = useCallback(async () => {
    if (!supabaseConfigured) return
    const id = ++reqId.current
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const live = await fetchLiveDataset()
      if (id !== reqId.current) return
      // Неполный ответ базы не заменяет рабочие данные на экране
      if (!isDataset(live.data)) throw new Error('incomplete')
      cache.set(CACHE_KEY, live)
      setState({ data: live.data, origin: 'live', updatedAt: live.updatedAt, loading: false, error: null })
    } catch (e) {
      if (id !== reqId.current) return
      const message = e instanceof Error ? e.message : 'unknown'
      console.warn('[data] база недоступна, остаёмся на резервной копии:', message)
      setState((s) => ({ ...s, loading: false, error: message }))
    }
  }, [])

  useEffect(() => { void load() }, [load])

  // Вернулся интернет — пробуем обновить. Вернулись в приложение после долгого перерыва — тоже.
  useEffect(() => {
    let hiddenAt = 0
    const onOnline = () => { void load() }
    const onVisible = () => {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return }
      if (hiddenAt && Date.now() - hiddenAt > 10 * 60_000) void load()
    }
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load])

  const api = useMemo<DataApi>(() => ({ ...state, reload: () => void load(), configured: supabaseConfigured }), [state, load])
  return <DataContext.Provider value={api}>{children}</DataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData(): DataApi {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData outside DataProvider')
  return ctx
}
