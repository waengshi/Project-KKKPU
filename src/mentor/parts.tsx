import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import type { Dataset, Lang, Organization, PathId } from '../lib/types'
import { StatusBadge } from '../components/Status'
import { RIVER_D, RIVER_H, RIVER_W, stopPoints } from './river'
import { routeLinks } from '../lib/directions'
import { statOf, stopAction, type Attach, type LinkItem } from './engine'
import { IS_APP, SITE_ORIGIN, shareLink } from '../lib/native'

// Тексты частей чата и страницы маршрута
export const UI = {
  ru: {
    title: 'BAGYT', sub: 'бесплатный помощник: профессия, работа, город',
    placeholder: 'Напиши ответ или вопрос…', send: 'Отправить', restart: 'Начать заново', typing: 'BAGYT пишет…',
    routeTitle: 'Маршрут на 30 дней', places: 'Места в Семее', steps: 'Шаги', w1: 'Неделя 1', w2: 'Неделя 2', w34: 'Недели 3–4',
    poster: 'Постер для сторис', posterBusy: 'Готовим постер…', posterErr: 'Не получилось сделать постер. Попробуй ещё раз.',
    onMap: 'Открыть на карте', copy: 'Скопировать ссылку', copied: 'Ссылка скопирована', fewPlaces: 'Для этого направления в проверенных данных пока мало мест. Команда добавит новые после проверки.',
    more: 'Подробнее о направлении', mapLink: 'на карте', wage: 'Средняя зарплата', unemp: 'Безработица',
    statNote: 'Средние по региону, Бюро национальной статистики.', abai: 'Область Абай', astana: 'Астана', almaty: 'Алматы',
    pilotSending: 'Отправляем…', pilotSent: 'Отправлено анонимно', pilotError: 'Не отправилось.', pilotRetry: 'Повторить',
    pilotOff: 'База не подключена: ответ остался на устройстве.', you: 'Ты', close: 'Закрыть', ask: 'Спросить BAGYT', go: 'как добраться (2GIS)',
  },
  kk: {
    title: 'BAGYT', sub: 'тегін көмекші: мамандық, жұмыс, қала',
    placeholder: 'Жауабыңды немесе сұрағыңды жаз…', send: 'Жіберу', restart: 'Қайта бастау', typing: 'BAGYT жазып жатыр…',
    routeTitle: '30 күндік маршрут', places: 'Семейдегі орындар', steps: 'Қадамдар', w1: '1-апта', w2: '2-апта', w34: '3–4-апта',
    poster: 'Сторис үшін постер', posterBusy: 'Постер дайындалуда…', posterErr: 'Постер жасалмады. Қайта байқап көр.',
    onMap: 'Картадан ашу', copy: 'Сілтемені көшіру', copied: 'Сілтеме көшірілді', fewPlaces: 'Бұл бағыт үшін тексерілген деректерде орын әзірге аз. Команда тексергеннен кейін жаңаларын қосады.',
    more: 'Бағыт туралы толығырақ', mapLink: 'картада', wage: 'Орташа жалақы', unemp: 'Жұмыссыздық',
    statNote: 'Өңір бойынша орташа, Ұлттық статистика бюросы.', abai: 'Абай облысы', astana: 'Астана', almaty: 'Алматы',
    pilotSending: 'Жіберілуде…', pilotSent: 'Жасырын жіберілді', pilotError: 'Жіберілмеді.', pilotRetry: 'Қайталау',
    pilotOff: 'База қосылмаған: жауап құрылғыда қалды.', you: 'Сен', close: 'Жабу', ask: 'BAGYT-тан сұрау', go: 'қалай жетуге болады (2GIS)',
  },
} as const
export const useUI = () => UI[useLang().lang]

export const routeUrl = (path: PathId, stops: string[]) => `/route?p=${path}&s=${stops.join(',')}`

/** Схема маршрута: река и пронумерованные остановки (лёгкий SVG, без карты) */
export function RouteSketch({ count, label }: { count: number; label: string }) {
  const pts = stopPoints(count)
  return (
    <svg className="sketch" viewBox={`0 0 ${RIVER_W} ${RIVER_H}`} role="img" aria-label={label}>
      <path d={RIVER_D} className="rv-band" />
      <path d={RIVER_D} className="rv-line" />
      {pts.map(([x, y], i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
          <circle r="14" className="rv-stop" />
          <text className="rv-num" textAnchor="middle" dy="5">{i + 1}</text>
        </g>
      ))}
    </svg>
  )
}

export function routeSteps(data: Dataset, path: PathId, lang: Lang) {
  const p = data.paths.find((x) => x.id === path)
  const ui = UI[lang]
  const weeks = [ui.w1, ui.w2, ui.w34]
  return (p?.missions ?? []).slice(0, 3).map((m, i) => ({ week: weeks[i], title: m.title[lang], desc: m.description[lang], hours: m.hours }))
}

/** Остановки маршрута: место, что там сделать, ссылки */
export function StopList({ orgs }: { orgs: Organization[] }) {
  const { L } = useLang()
  const ui = useUI()
  return (
    <ol className="stops">
      {orgs.map((o, i) => (
        <li key={o.id}>
          <span className="stop-n" aria-hidden="true">{i + 1}</span>
          <div>
            <Link className="stop-name" to={`/organizations/${o.id}`}>{L(o.name)}</Link>
            <p className="stop-act">{L(stopAction(o))}</p>
            <p className="stop-meta">{L(o.address)} · <Link to={`/map?org=${o.id}`}>{ui.mapLink}</Link> · <a href={routeLinks([{ lat: o.lat, lng: o.lng }])[0].url} target="_blank" rel="noopener noreferrer">{ui.go}</a></p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function StepList({ path }: { path: PathId }) {
  const { lang } = useLang()
  const { data } = useData()
  return (
    <ol className="steps-list">
      {routeSteps(data, path, lang).map((s) => (
        <li key={s.week}>
          <span className="week">{s.week}</span>
          <strong>{s.title}</strong>
          <span>{s.desc}</span>
        </li>
      ))}
    </ol>
  )
}

/** Кнопки маршрута: постер, карта, ссылка */
export function RouteActions({ path, stops, compact = false, mapLink = true }: { path: PathId; stops: string[]; compact?: boolean; mapLink?: boolean }) {
  const { lang } = useLang()
  const { data } = useData()
  const ui = useUI()
  const [state, setState] = useState<'idle' | 'busy' | 'err' | 'copied'>('idle')

  const poster = async () => {
    setState('busy')
    try {
      const m = await import('./poster')
      await m.sharePoster({ data, path, stops, lang })
      setState('idle')
    } catch {
      setState('err')
    }
  }
  const copy = async () => {
    const url = SITE_ORIGIN + routeUrl(path, stops)
    try {
      if (IS_APP && compact) await shareLink(url)
      else if (navigator.share && compact) await navigator.share({ url })
      else { await navigator.clipboard.writeText(url); setState('copied') }
    } catch { /* отмена */ }
  }

  return (
    <div className="route-actions">
      <button type="button" className="btn small" onClick={poster} disabled={state === 'busy'}>{state === 'busy' ? ui.posterBusy : ui.poster}</button>
      {mapLink && <Link className="btn small ghost" to={routeUrl(path, stops)}>{ui.onMap}</Link>}
      <button type="button" className="btn small ghost" onClick={copy}>{ui.copy}</button>
      {state === 'err' && <p className="err" role="status">{ui.posterErr}</p>}
      {state === 'copied' && <p className="ok" role="status">{ui.copied}</p>}
    </div>
  )
}

function RouteCard({ path, stops }: { path: PathId; stops: string[] }) {
  const { L } = useLang()
  const { data } = useData()
  const ui = useUI()
  const p = data.paths.find((x) => x.id === path)
  const orgs = stops.map((id) => data.organizations.find((o) => o.id === id)).filter(Boolean) as Organization[]
  return (
    <div className="att route-card">
      <div className="att-kicker">{ui.routeTitle}</div>
      <div className="att-title">{L(p?.name)}</div>
      <RouteSketch count={orgs.length} label={`${ui.routeTitle}: ${orgs.map((o) => L(o.name)).join(', ')}`} />
      <div className="att-sub">{ui.places}</div>
      <StopList orgs={orgs} />
      {orgs.length < 2 && <p className="note">{ui.fewPlaces}</p>}
      <div className="att-sub">{ui.steps}</div>
      <StepList path={path} />
      <RouteActions path={path} stops={stops} compact />
    </div>
  )
}

function PathCard({ path, main }: { path: PathId; main?: boolean }) {
  const { L } = useLang()
  const { data } = useData()
  const ui = useUI()
  const p = data.paths.find((x) => x.id === path)
  if (!p) return null
  return (
    <div className={'att path-card' + (main ? ' main' : '')} style={{ ['--pc' as string]: `var(--p-${p.id})` }}>
      <div className="att-title">{L(p.name)}</div>
      <p>{L(p.summary)}</p>
      <ul className="mini-skills">{p.skills.slice(0, 3).map((s, i) => <li key={i}>{L(s)}</li>)}</ul>
      <Link to={`/paths/${p.id}`} className="att-link">{ui.more} →</Link>
    </div>
  )
}

function StatsCard() {
  const { data } = useData()
  const ui = useUI()
  const money = (v?: number) => (v ? new Intl.NumberFormat('ru-RU').format(v) + ' ₸' : '—')
  const pct = (v?: number) => (v != null ? String(v).replace('.', ',') + '%' : '—')
  const rows: { k: string; a: string; s: string; l: string }[] = [
    { k: ui.wage, a: money(statOf(data, 'wage', 'abai')?.value), s: money(statOf(data, 'wage', 'astana')?.value), l: money(statOf(data, 'wage', 'almaty')?.value) },
    { k: ui.unemp, a: pct(statOf(data, 'unemployment', 'abai')?.value), s: pct(statOf(data, 'unemployment', 'astana')?.value), l: pct(statOf(data, 'unemployment', 'almaty')?.value) },
  ]
  return (
    <div className="att stats-card">
      <table>
        <thead><tr><th /><th>{ui.abai}</th><th>{ui.astana}</th><th>{ui.almaty}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.k}><th scope="row">{r.k}</th><td>{r.a}</td><td>{r.s}</td><td>{r.l}</td></tr>)}</tbody>
      </table>
      <p className="note">{ui.statNote} <a href="https://stat.gov.kz/ru/region/abay/" target="_blank" rel="noopener noreferrer">stat.gov.kz</a></p>
    </div>
  )
}

function OrgsCard({ ids }: { ids: string[] }) {
  const { L } = useLang()
  const { data } = useData()
  const ui = useUI()
  const orgs = ids.map((id) => data.organizations.find((o) => o.id === id)).filter(Boolean) as Organization[]
  return (
    <ul className="att orgs-card">
      {orgs.map((o) => (
        <li key={o.id}>
          <Link to={`/organizations/${o.id}`} className="org-name">{L(o.name)}</Link>
          <span className="org-meta">{L(o.address)} · <Link to={`/map?org=${o.id}`}>{ui.mapLink}</Link></span>
          {o.phone && o.status !== 'osm' && <a className="org-meta" href={'tel:' + o.phone.replace(/[^\d+]/g, '')}>{o.phone}</a>}
          <StatusBadge status={o.status} />
        </li>
      ))}
    </ul>
  )
}

function LinksCard({ items }: { items: LinkItem[] }) {
  const { L } = useLang()
  return (
    <ul className="att links-card">
      {items.map((x) => (
        <li key={x.url}>
          <a href={x.url} {...(x.url.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{L(x.label)}{x.url.startsWith('http') ? ' ↗' : ''}</a>
        </li>
      ))}
    </ul>
  )
}

export function AttachView({ a }: { a: Attach }) {
  switch (a.k) {
    case 'route': return <RouteCard path={a.path} stops={a.stops} />
    case 'path': return <PathCard path={a.path} main={a.main} />
    case 'stats': return <StatsCard />
    case 'orgs': return <OrgsCard ids={a.ids} />
    case 'links': return <LinksCard items={a.items} />
  }
}
