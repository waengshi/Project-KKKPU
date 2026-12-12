import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { supabase } from '../lib/supabase'
import { withTimeout } from '../lib/net'
import { ageFromGrade, hoursFromAnswers, pickOpportunities, QUIZ, rankPaths, type Answers, type Ranked } from '../lib/quiz'
import type { Opportunity, PathId } from '../lib/types'
import { BackIcon, CheckIcon, ChevIcon } from '../components/Icons'
import { StatusBadge } from '../components/Status'
import { useReveal } from '../lib/useReveal'

type Screen = 'start' | 'pre' | 'quiz' | 'results' | 'compare' | 'plan'
interface Metric { count?: string; clear?: string }
interface TestState {
  screen: Screen; grade: number; qi: number; answers: Answers
  pre: Metric; post: Metric; path: PathId | null; feedback: 'all' | 'one' | 'none' | null; sent: boolean
}

const COUNT_OPTS = ['0', '1–2', '3–4', '5+']
const CLEAR_OPTS = ['1', '2', '3', '4', '5']
const KEY = 'youthera:test:v1'
const fresh = (): TestState => ({ screen: 'start', grade: 9, qi: 0, answers: {}, pre: {}, post: {}, path: null, feedback: null, sent: false })

// Прогресс хранится в sessionStorage: обновление страницы не сбрасывает тест
function load(): TestState {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (raw) return { ...fresh(), ...JSON.parse(raw) }
  } catch { /* нет хранилища */ }
  return fresh()
}

export default function Test() {
  const { t, L, lang } = useLang()
  const { data } = useData()
  const [st, setSt] = useState<TestState>(load)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const scope = useReveal<HTMLDivElement>([st.screen, st.qi])

  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify(st)) } catch { /* не критично */ }
  }, [st])

  const set = (patch: Partial<TestState>) => setSt((s) => ({ ...s, ...patch }))
  const go = (screen: Screen) => { set({ screen }); window.scrollTo(0, 0) }

  const age = ageFromGrade(st.grade)
  const hours = hoursFromAnswers(st.answers)
  const ranking: Ranked = useMemo(() => rankPaths(st.answers), [st.answers])
  const pathOf = (id: PathId) => data.paths.find((p) => p.id === id)!
  const orgOf = (o: Opportunity | null) => (o?.organizationId ? data.organizations.find((x) => x.id === o.organizationId) : undefined)
  const mapLink = (o: Opportunity | null, path: PathId) => {
    const org = orgOf(o)
    if (org) return `/map?org=${org.id}`
    const cat = o?.category || pathOf(path).categories[0]
    return `/map?cat=${cat}`
  }

  const chips = (group: 'pre' | 'post', key: keyof Metric, opts: string[]) => (
    <div className="chips" role="radiogroup">
      {opts.map((o) => (
        <button key={o} type="button" role="radio" className="chip" aria-checked={st[group][key] === o}
          onClick={() => set({ [group]: { ...st[group], [key]: o } } as Partial<TestState>)}>{o}</button>
      ))}
    </div>
  )

  // ---------- экраны ----------
  if (st.screen === 'start') {
    return (
      <div className="wrap" ref={scope}>
        <div className="screen">
          <h1 className="h1" data-reveal dangerouslySetInnerHTML={{ __html: t('heroTitle') }} />
          <p className="sub" data-reveal>{t('heroSub')}</p>
          <div className="label" data-reveal>{t('yourGrade')}</div>
          <div className="chips" role="radiogroup" aria-label={t('yourGrade')} data-reveal>
            {[8, 9, 10, 11].map((g) => (
              <button key={g} type="button" role="radio" className="chip" aria-checked={st.grade === g} onClick={() => set({ grade: g })}>{g}</button>
            ))}
          </div>
          <div className="bottom">
            <button className="btn block" type="button" onClick={() => go('pre')}>{t('start')}</button>
            <p className="note center">{t('privacy')}</p>
          </div>
        </div>
      </div>
    )
  }

  if (st.screen === 'pre') {
    return (
      <div className="wrap" ref={scope}>
        <div className="screen">
          <div className="topline"><button className="iconbtn" type="button" aria-label={t('back')} onClick={() => go('start')}><BackIcon /></button></div>
          <h1 className="h2" style={{ marginTop: 16 }} data-reveal dangerouslySetInnerHTML={{ __html: t('preTitle') }} />
          <div className="q" data-reveal>{t('preCount')}</div>
          {chips('pre', 'count', COUNT_OPTS)}
          <div className="q" data-reveal>{t('preClear')}</div>
          {chips('pre', 'clear', CLEAR_OPTS)}
          <div className="bottom"><button className="btn block" type="button" onClick={() => { set({ qi: 0 }); go('quiz') }}>{t('next')}</button></div>
        </div>
      </div>
    )
  }

  if (st.screen === 'quiz') {
    const q = QUIZ[st.qi]
    const sel = st.answers[q.id]
    const next = () => {
      if (st.qi < QUIZ.length - 1) set({ qi: st.qi + 1 })
      else go('results')
    }
    return (
      <div className="wrap" ref={scope}>
        <div className="screen">
          <div className="topline">
            <button className="iconbtn" type="button" aria-label={t('back')} onClick={() => (st.qi > 0 ? set({ qi: st.qi - 1 }) : go('pre'))}><BackIcon /></button>
            <div className="progress" aria-hidden="true">{QUIZ.map((_, i) => <i key={i} className={i <= st.qi ? 'on' : ''} />)}</div>
            <span className="count">{t('counted', { n: st.qi + 1, total: QUIZ.length })}</span>
          </div>
          <h1 className="h2" style={{ marginTop: 20 }} data-reveal key={q.id}>{L(q.q)}</h1>
          <div className="stack" role="radiogroup" style={{ marginTop: 24 }}>
            {q.opts.map((o, i) => (
              <button key={i} type="button" role="radio" className="opt" aria-checked={sel === i} data-reveal
                onClick={() => set({ answers: { ...st.answers, [q.id]: i } })}>
                <span>{L(o.t)}</span><span className="radio">{sel === i ? <CheckIcon /> : null}</span>
              </button>
            ))}
          </div>
          <div className="bottom">
            <button className="btn block" type="button" onClick={next}>{t('next')}</button>
            <button className="link-btn" type="button" onClick={() => { const a = { ...st.answers }; delete a[q.id]; set({ answers: a }); next() }}>{t('skipQ')}</button>
          </div>
        </div>
      </div>
    )
  }

  if (st.screen === 'results') {
    return (
      <div className="wrap" ref={scope}>
        <div className="screen">
          <div className="topline"><button className="iconbtn" type="button" aria-label={t('back')} onClick={() => { set({ qi: QUIZ.length - 1 }); go('quiz') }}><BackIcon /></button></div>
          <h1 className="h2" style={{ marginTop: 16 }} data-reveal dangerouslySetInnerHTML={{ __html: t('resultsTitle') }} />
          <p className="note" data-reveal>Семей · {t('gradeLbl', { n: st.grade })} · {t('hoursLbl', { n: hours })}</p>
          {ranking.explore && <p className="note">{t('explore')}</p>}
          <div className="stack" style={{ marginTop: 18, gap: 12 }}>
            {ranking.items.map((it, idx) => {
              const p = pathOf(it.id)
              const { best, later } = pickOpportunities(data.opportunities, it.id, age, hours)
              return (
                <button key={it.id} type="button" className={'dcard' + (idx === 0 ? ' best' : '')} data-reveal onClick={() => { set({ path: it.id }); go('compare') }}>
                  <div className="dhead"><span className="dname">{L(p.name)}</span><ChevIcon /></div>
                  <p className="dtext">{best ? L(best.title) : L(p.summary)}</p>
                  <div className="tags">
                    {!ranking.explore && <span className={'tag' + (it.fit === 'high' ? ' pink' : '')}>{t('match')}: {t(it.fit)}</span>}
                    {best && <span className="tag cyan">{t('fromAge', { n: best.minAge })}</span>}
                    {best && <StatusBadge status={best.status} />}
                    {later && <span className="tag amber">{t('opensAt', { n: later.minAge })}{L(later.title)}</span>}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  const path = st.path ? pathOf(st.path) : pathOf(ranking.items[0].id)
  const { best } = pickOpportunities(data.opportunities, path.id, age, hours)

  if (st.screen === 'compare') {
    const stat = (id: string) => data.stats.find((s) => s.id === id)
    const money = (v?: number) => (v ? new Intl.NumberFormat('ru-RU').format(v) + ' ₸' : '—')
    const wA = stat('wage-abai-2026q2'), wS = stat('wage-astana-2026q2'), wL = stat('wage-almaty-2026q2')
    const uA = stat('unemp-abai-2026q3'), uS = stat('unemp-astana-2026q3'), uL = stat('unemp-almaty-2026q3')
    const pct = (v?: number) => (v != null ? String(v).replace('.', ',') + '%' : '—')
    return (
      <div className="wrap" ref={scope}>
        <div className="screen">
          <div className="topline"><button className="iconbtn" type="button" aria-label={t('back')} onClick={() => go('results')}><BackIcon /></button></div>
          <h1 className="h2" style={{ marginTop: 16 }} data-reveal dangerouslySetInnerHTML={{ __html: t('compareTitle') }} />
          <p className="note" data-reveal>{L(path.name)}. {t('compareSub')}</p>
          <table className="table" data-reveal>
            <thead><tr><th scope="col" style={{ width: '28%' }} /><th scope="col" style={{ width: '36%', color: 'var(--cyan)' }}>{t('inSemey')}</th><th scope="col" style={{ width: '36%', color: 'var(--pink)' }}>{t('inBig')}</th></tr></thead>
            <tbody>
              <tr><th scope="row">{t('rWage')}<small>{wA ? L(wA.period) : ''}</small></th><td>{money(wA?.value)}</td><td>{money(wS?.value)}<small>Астана</small>{money(wL?.value)}<small>Алматы</small></td></tr>
              <tr><th scope="row">{t('rUnemp')}<small>{uA ? L(uA.period) : ''}</small></th><td>{pct(uA?.value)}</td><td>{pct(uS?.value)} / {pct(uL?.value)}<small>Астана / Алматы</small></td></tr>
              <tr><th scope="row">{t('rNow')}</th><td>{best ? L(best.title) : '—'}</td><td>{L(path.bigCityNext)}</td></tr>
            </tbody>
          </table>
          <p className="note">{t('statNote')} <a href="https://stat.gov.kz/ru/region/abay/" target="_blank" rel="noopener noreferrer">stat.gov.kz</a></p>
          <div className="bottom">
            <button className="btn block" type="button" onClick={() => go('plan')}>{t('getPlan')}</button>
            <button className="link-btn" type="button" onClick={() => go('results')}>{t('toDirs')}</button>
          </div>
        </div>
      </div>
    )
  }

  // ---------- план ----------
  const steps = [
    { week: t('week1'), title: best ? L(best.title) : L(path.missions[0]?.title), desc: best?.description ? L(best.description) : L(path.missions[0]?.description), color: 'var(--cyan)' },
    { week: t('week2'), title: t('s2'), desc: t('s2d'), color: 'var(--pink)' },
    { week: t('week34'), title: t('s3'), desc: t('s3d'), color: 'var(--amber)' },
  ]
  const planText = `${t('planHeader')} (${L(path.name)})\n` + steps.map((s, i) => `${i + 1}. ${s.week}: ${s.title}${s.desc ? ' — ' + s.desc : ''}`).join('\n')

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: planText })
      else { await navigator.clipboard.writeText(planText); setMsg({ ok: true, text: t('copied') }) }
    } catch { /* пользователь отменил */ }
  }

  const sendPilot = async () => {
    if (!supabase || busy) return
    setBusy(true)
    try {
      // Только вставка: политика RLS не даёт анонимному посетителю читать чужие ответы
      const { error } = await withTimeout(async (signal) => await supabase!.from('pilot_feedback').insert({
        city: 'semey', grade: st.grade, path_id: path.id, lang,
        pre_count: st.pre.count ?? null, pre_clear: st.pre.clear ? Number(st.pre.clear) : null,
        post_count: st.post.count ?? null, post_clear: st.post.clear ? Number(st.post.clear) : null,
        will_do: st.feedback,
      }).abortSignal(signal), 7000)
      if (error) throw error
      set({ sent: true }); setMsg({ ok: true, text: t('sentPilot') })
    } catch {
      setMsg({ ok: false, text: t('pilotErr') })
    } finally { setBusy(false) }
  }

  return (
    <div className="wrap" ref={scope}>
      <div className="screen">
        <div className="topline"><button className="iconbtn" type="button" aria-label={t('back')} onClick={() => go('compare')}><BackIcon /></button></div>
        <h1 className="h2" style={{ marginTop: 16 }} data-reveal dangerouslySetInnerHTML={{ __html: t('planTitle') }} />
        <div className="stack" style={{ marginTop: 18, gap: 12 }}>
          {steps.map((s, i) => (
            <div className="planstep" key={i} data-reveal>
              <div className="num" style={{ background: s.color }}>{i + 1}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="week" style={{ color: s.color }}>{s.week}</div>
                <div className="stitle">{s.title}</div>
                {s.desc && <p className="sdesc">{s.desc}</p>}
                {i === 0 && best && (
                  <div className="tags">
                    <StatusBadge status={best.status} />
                    {best.url && <a className="tag cyan" href={best.url} target="_blank" rel="noopener noreferrer">{t('openLink')} ↗</a>}
                    {best.format === 'offline' && <Link className="tag cyan" to={mapLink(best, path.id)}>{t('whereOnMap')}</Link>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="label">{t('willDo')}</div>
        <div className="chips" role="radiogroup">
          {(['all', 'one', 'none'] as const).map((k) => (
            <button key={k} type="button" role="radio" className="chip" aria-checked={st.feedback === k} onClick={() => set({ feedback: k })}>{t(k)}</button>
          ))}
        </div>
        <div className="label">{t('afterTitle')}</div>
        <div className="q" style={{ marginTop: 0 }}>{t('postCount')}</div>
        {chips('post', 'count', COUNT_OPTS)}
        <div className="q">{t('postClear')}</div>
        {chips('post', 'clear', CLEAR_OPTS)}

        {msg && <p className={msg.ok ? 'ok' : 'err'} role="status">{msg.text}</p>}

        <div className="bottom">
          <button className="btn block" type="button" onClick={share}>{t('share')}</button>
          <Link className="btn block ghost" to={`/paths/${path.id}`}>{t('navPaths')}: {L(path.name)}</Link>
          {supabase && !st.sent && (
            <>
              <button className="btn block ghost" type="button" disabled={busy} onClick={sendPilot}>{t('sendPilot')}</button>
              <p className="note center" style={{ marginTop: 0 }}>{t('pilotNote')}</p>
            </>
          )}
          <button className="link-btn" type="button" onClick={() => { setSt(fresh()); setMsg(null); window.scrollTo(0, 0) }}>{t('restart')}</button>
        </div>
      </div>
    </div>
  )
}
