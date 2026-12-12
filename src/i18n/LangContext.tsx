import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { STR, type StrKey } from './strings'
import type { Lang, Text } from '../lib/types'

interface LangApi {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: StrKey, vars?: Record<string, string | number>) => string
  L: (text: Text | undefined | null) => string
}

const LangContext = createContext<LangApi | null>(null)

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('youthera:lang')
    if (saved === 'ru' || saved === 'kk') return saved
  } catch { /* нет доступа к хранилищу */ }
  return 'ru'
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang === 'kk' ? 'kk' : 'ru'
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try { localStorage.setItem('youthera:lang', l) } catch { /* не критично */ }
  }, [])

  const api = useMemo<LangApi>(() => ({
    lang,
    setLang,
    t: (key, vars) => {
      let s: string = STR[lang][key] ?? STR.ru[key] ?? key
      if (vars) for (const k of Object.keys(vars)) s = s.replace(`{${k}}`, String(vars[k]))
      return s
    },
    L: (text) => (text ? text[lang] || text.ru : ''),
  }), [lang, setLang])

  return <LangContext.Provider value={api}>{children}</LangContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLang(): LangApi {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang outside LangProvider')
  return ctx
}

/** Форматирует ISO-дату как 13.12.2026 */
// eslint-disable-next-line react-refresh/only-export-components
export function fmtDate(iso: string): string {
  const d = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('ru-RU')
}
