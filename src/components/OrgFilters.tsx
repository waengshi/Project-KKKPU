import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import type { Category, CategoryId, Organization } from '../lib/types'

/** Фильтр по категории и поиску; состояние живёт в адресе (?cat=…&q=…), поэтому ссылкой можно поделиться */
// eslint-disable-next-line react-refresh/only-export-components
export function useOrgFilter(orgs: Organization[]) {
  const [params, setParams] = useSearchParams()
  const cat = (params.get('cat') as CategoryId | null) || null
  const q = params.get('q') || ''

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    if (key === 'cat') next.delete('org')
    setParams(next, { replace: true })
  }

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return orgs
      .filter((o) => !cat || o.category === cat)
      .filter((o) => !needle || (o.name.ru + ' ' + o.name.kk + ' ' + o.address.ru).toLowerCase().includes(needle))
  }, [orgs, cat, q])

  return { filtered, cat, q, setCat: (c: CategoryId | null) => update('cat', c), setQ: (v: string) => update('q', v) }
}

export function OrgFilters({ categories, cat, setCat, q, setQ, count }: {
  categories: Category[]; cat: CategoryId | null; setCat: (c: CategoryId | null) => void
  q: string; setQ: (v: string) => void; count: number
}) {
  const { t, L } = useLang()
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="filters" role="group" aria-label="Категории">
        <button type="button" className="fchip" aria-pressed={!cat} onClick={() => setCat(null)}>{t('allCats')}</button>
        {categories.map((c) => (
          <button key={c.id} type="button" className="fchip" aria-pressed={cat === c.id} onClick={() => setCat(cat === c.id ? null : c.id)}>
            <span className="dot" style={{ background: c.color }} />{L(c.name)}
          </button>
        ))}
      </div>
      <div className="row" style={{ alignItems: 'center' }}>
        <input className="search" type="search" value={q} placeholder={t('search')} aria-label={t('search')} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
        <span className="count">{t('found', { n: count })}</span>
      </div>
    </div>
  )
}
