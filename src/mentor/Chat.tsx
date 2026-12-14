import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../i18n/LangContext'
import { MentorProvider, useMentor } from './MentorContext'
import { AttachView, useUI } from './parts'
import type { Chip, Msg } from './engine'

/** Текст ответа: абзацы и строки */
function Rich({ text }: { text: string }) {
  const paras = text.split(/\n{2,}/)
  return <>{paras.map((p, i) => <p key={i}>{p.split('\n').map((line, j) => <Fragment key={j}>{j > 0 && <br />}{line}</Fragment>)}</p>)}</>
}

function RiverMark({ size = 36 }: { size?: number }) {
  return (
    <svg className="river-mark" width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="18" className="rm-bg" />
      <path d="M6 14c5-4 9 4 13 0s8-3 11 1M6 21c5-4 9 4 13 0s8-3 11 1" className="rm-wave" />
    </svg>
  )
}

interface ChatProps { compact?: boolean; onLeave?: () => void; autoFocus?: boolean; ask?: string }

/**
 * Чат с BAGYT. Весь «мозг» (engine, knowledge, lexicon) грузится вместе с этим файлом,
 * только когда чат открыт: главная страница остаётся лёгкой. Разговор хранится в sessionStorage.
 */
export function Chat(props: ChatProps) {
  return <MentorProvider><ChatBody {...props} /></MentorProvider>
}

function ChatBody({ compact = false, onLeave, autoFocus = false, ask }: ChatProps) {
  const { lang, L } = useLang()
  const ui = useUI()
  const navigate = useNavigate()
  const { st, send, choose, reset, pilot, retryPilot } = useMentor()
  const asked = useRef(false)
  useEffect(() => {
    if (!ask || asked.current) return
    asked.current = true
    send(ask)
  }, [ask, send])
  const [text, setText] = useState('')
  const logRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Телефон: при открытии чата клавиатуру сами не поднимаем, а пока человек печатает —
  // прячем нижнюю панель (класс chat-typing), чтобы поле ввода и переписке хватало места
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  const blurTimer = useRef<number | undefined>(undefined)
  useEffect(() => { if (autoFocus && !touch) inputRef.current?.focus() }, [autoFocus, touch])
  useEffect(() => () => {
    window.clearTimeout(blurTimer.current)
    document.documentElement.classList.remove('chat-typing')
  }, [])
  const onInputFocus = () => {
    window.clearTimeout(blurTimer.current)
    if (!compact && touch) document.documentElement.classList.add('chat-typing')
    // клавиатура уменьшила экран — показываем последние сообщения
    window.setTimeout(() => { const el = logRef.current; if (el) el.scrollTop = el.scrollHeight }, 250)
  }
  const onInputBlur = () => {
    blurTimer.current = window.setTimeout(() => document.documentElement.classList.remove('chat-typing'), 120)
  }

  // Новое сообщение — прокрутить вниз
  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [st.msgs.length])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    send(t)
    setText('')
  }

  const onChip = (c: Chip) => {
    if (c.act.t === 'nav') { onLeave?.(); navigate(c.act.to); return }
    choose(c.act, c.label)
  }

  const lastId = st.msgs[st.msgs.length - 1]?.id

  const pilotLine = (m: Msg) => {
    if (!m.pilot || pilot === 'idle') return null
    if (pilot === 'sending') return <p className="pilot">{ui.pilotSending}</p>
    if (pilot === 'sent') return <p className="pilot ok">✓ {ui.pilotSent}</p>
    if (pilot === 'off') return <p className="pilot">{ui.pilotOff}</p>
    return <p className="pilot err">{ui.pilotError} <button type="button" className="link-btn" onClick={retryPilot}>{ui.pilotRetry}</button></p>
  }

  return (
    <section className={'chat' + (compact ? ' compact' : '')} aria-label={ui.title}>
      <header className="chat-head">
        <RiverMark />
        <div className="chat-who">
          <strong>{ui.title}</strong>
          <span>{ui.sub}</span>
        </div>
        <button type="button" className="iconbtn" onClick={reset} aria-label={ui.restart} title={ui.restart}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
        </button>
        {onLeave && (
          <button type="button" className="iconbtn" onClick={onLeave} aria-label={ui.close} title={ui.close}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        )}
      </header>

      <div className="chat-log" ref={logRef} role="log" aria-live="polite" aria-relevant="additions">
        {st.msgs.map((m) => (
          <div key={m.id} className={'msg ' + m.from}>
            <div className="bubble">
              {m.from === 'me' ? <p>{m.text[lang]}</p> : <Rich text={L(m.text)} />}
            </div>
            {m.attach?.map((a, i) => <AttachView key={i} a={a} />)}
            {pilotLine(m)}
            {m.id === lastId && m.chips && (
              <div className="chips-row" role="group">
                {m.chips.map((c, i) => (
                  <button key={i} type="button" className="chip" onClick={() => onChip(c)}>{L(c.label)}</button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <form className="composer" onSubmit={submit}>
        <label className="sr-only" htmlFor={compact ? 'chat-input-dock' : 'chat-input'}>{ui.placeholder}</label>
        <textarea
          id={compact ? 'chat-input-dock' : 'chat-input'}
          ref={inputRef}
          rows={1}
          maxLength={200}
          value={text}
          placeholder={ui.placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e) } }}
          onFocus={onInputFocus}
          onBlur={onInputBlur}
          enterKeyHint="send"
        />
        {/* нажатие «Отправить» не забирает фокус у поля: клавиатура не прячется, ничего не прыгает */}
        <button type="submit" className="send" disabled={!text.trim()} aria-label={ui.send} onMouseDown={(e) => e.preventDefault()}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
        </button>
      </form>
    </section>
  )
}

export { RiverMark }
