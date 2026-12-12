import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useData } from '../lib/DataContext'
import { useLang } from '../i18n/LangContext'
import { insertRow, supabaseConfigured } from '../lib/supabase'
import { withTimeout } from '../lib/net'
import type { Text } from '../lib/types'
import { initialState, pilotPayload, step, type Act, type MentorState } from './engine'

export type PilotStatus = 'idle' | 'sending' | 'sent' | 'error' | 'off'

interface MentorApi {
  st: MentorState
  send: (text: string) => void
  choose: (act: Act, label: Text) => void
  reset: () => void
  pilot: PilotStatus
  retryPilot: () => void
}

const KEY = 'youthera:mentor:v2'
const PILOT_KEY = 'youthera:mentor:pilot'
const Ctx = createContext<MentorApi | null>(null)

// Разговор живёт в sessionStorage: обновление страницы его не сбрасывает, закрытие вкладки — да
function load(): MentorState {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as MentorState
      if (s && s.v === 2 && Array.isArray(s.msgs) && s.msgs.length) return s
    }
  } catch { /* нет хранилища */ }
  return initialState()
}
function loadPilot(): PilotStatus {
  try { return sessionStorage.getItem(PILOT_KEY) === 'sent' ? 'sent' : 'idle' } catch { return 'idle' }
}

export function MentorProvider({ children }: { children: ReactNode }) {
  const { data } = useData()
  const { lang } = useLang()
  const [st, setSt] = useState<MentorState>(load)
  const [pilot, setPilot] = useState<PilotStatus>(loadPilot)

  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify(st)) } catch { /* не критично */ }
  }, [st])

  const send = useCallback((text: string) => {
    setSt((prev) => step(prev, { text }, data).st)
  }, [data])

  const choose = useCallback((act: Act, label: Text) => {
    setSt((prev) => step(prev, { act, label }, data).st)
  }, [data])

  const reset = useCallback(() => {
    setSt(initialState())
    setPilot('idle')
    try { sessionStorage.removeItem(PILOT_KEY) } catch { /* не критично */ }
  }, [])

  // Анонимный ответ пилота: один раз за разговор, когда школьник ответил «что сделаешь»
  useEffect(() => {
    if (pilot !== 'idle') return
    const payload = pilotPayload(st, lang)
    if (!payload) return
    if (!supabaseConfigured) { setPilot('off'); return }
    setPilot('sending')
    withTimeout((signal) => insertRow('pilot_feedback', payload, signal), 7000).then(
      () => { setPilot('sent'); try { sessionStorage.setItem(PILOT_KEY, 'sent') } catch { /* не критично */ } },
      () => setPilot('error'),
    )
  }, [st, lang, pilot])

  const api = useMemo<MentorApi>(() => ({
    st, send, choose, reset, pilot, retryPilot: () => setPilot('idle'),
  }), [st, send, choose, reset, pilot])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMentor(): MentorApi {
  const c = useContext(Ctx)
  if (!c) throw new Error('useMentor outside MentorProvider')
  return c
}
