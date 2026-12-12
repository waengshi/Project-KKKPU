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

function initialState(): DatasetState {
  // Сначала показываем то, что есть сразу: сохранённую копию или встроенную. Пустого экрана не бывает.
  const cached = supabaseConfigured ? cache.get<{ data: Dataset; updatedAt: string }>(CACHE_KEY) : null
  if (cached?.value?.data?.organizations?.length) {
    return { data: cached.value.data, origin: 'cache', updatedAt: cached.value.updatedAt, loading: supabaseConfigured, error: null }
  }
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

  // Вернулся интернет — пробуем обновить
  useEffect(() => {
    const onOnline = () => { void load() }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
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
