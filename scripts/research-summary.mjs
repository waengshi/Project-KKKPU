// Итоги тестирования с пользователями: читает research/usability.csv и research/sus.csv,
// считает успешность заданий, время и баллы SUS.
//   npm run research            — напечатать таблицы
//   npm run research -- --write — вписать их в README.md между метками research:start / research:end
// Строки, которые начинаются с #, пропускаются. Имён в таблицах нет: участник — это код У1, У2…
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const file = (p) => join(root, p)

export const TASKS = {
  T1: 'Поговорить с BAGYT и получить маршрут на 30 дней',
  T2: 'Открыть «Как добраться» до первого места маршрута',
  T3: 'Узнать, сколько часов в неделю можно работать в 15 лет',
  T4: 'Найти колледж на карте и открыть его карточку',
  T5: 'Сохранить постер маршрута или поделиться ссылкой',
}

/** CSV с кавычками: "текст, с запятой" */
export function parseCsv(text) {
  const rows = []
  for (const raw of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const cells = []
    let cur = ''
    let q = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (q) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ }
        else if (ch === '"') q = false
        else cur += ch
      } else if (ch === '"') q = true
      else if (ch === ',' || ch === ';') { cells.push(cur.trim()); cur = '' }
      else cur += ch
    }
    cells.push(cur.trim())
    rows.push(cells)
  }
  if (!rows.length) return []
  const [head, ...body] = rows
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])))
}

/** Балл SUS одного участника: нечётные (ответ − 1), чётные (5 − ответ), сумма × 2,5 */
export function susScore(answers) {
  if (answers.length !== 10 || answers.some((a) => !Number.isInteger(a) || a < 1 || a > 5)) return null
  const sum = answers.reduce((s, a, i) => s + (i % 2 === 0 ? a - 1 : 5 - a), 0)
  return sum * 2.5
}

const median = (xs) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—')
const fmt = (n, d = 0) => (n == null ? '—' : n.toFixed(d).replace('.', ','))

export function summarize(usability, sus) {
  const out = []
  const people = new Set([...usability.map((r) => r.participant), ...sus.map((r) => r.participant)].filter(Boolean))
  if (!people.size) {
    return 'Тестирование по заданиям ещё не проводилось: таблицы `research/usability.csv` и `research/sus.csv` пустые.'
  }
  const dates = [...new Set(usability.map((r) => r.date).filter(Boolean))].sort()
  out.push(`Участников: **${people.size}**${dates.length ? ` · даты: ${dates.join(', ')}` : ''}.`, '')

  if (usability.length) {
    out.push('| Задание | Попыток | Сам справился | С подсказкой | Медиана времени успешных, с |', '|---|---|---|---|---|')
    for (const [id, name] of Object.entries(TASKS)) {
      const rs = usability.filter((r) => r.task === id)
      if (!rs.length) continue
      const ok = rs.filter((r) => r.success === '1')
      const help = rs.filter((r) => r.success === '0.5')
      const times = ok.map((r) => Number(r.time_sec)).filter((t) => t > 0)
      out.push(`| ${id}. ${name} | ${rs.length} | ${ok.length} (${pct(ok.length, rs.length)}) | ${help.length} | ${fmt(median(times))} |`)
    }
    const all = usability.filter((r) => TASKS[r.task])
    const okAll = all.filter((r) => r.success === '1').length
    out.push('', `Всего заданий выполнено самостоятельно: **${okAll} из ${all.length} (${pct(okAll, all.length)})**.`, '')
  }

  if (sus.length) {
    const scores = sus
      .map((r) => ({ p: r.participant, s: susScore(Array.from({ length: 10 }, (_, i) => Number(r[`q${i + 1}`]))) }))
    const bad = scores.filter((x) => x.s == null).map((x) => x.p)
    const ok = scores.filter((x) => x.s != null).map((x) => x.s)
    if (ok.length) {
      const mean = ok.reduce((a, b) => a + b, 0) / ok.length
      out.push(
        `SUS: среднее **${fmt(mean, 1)}**, медиана ${fmt(median(ok), 1)}, от ${fmt(Math.min(...ok), 1)} до ${fmt(Math.max(...ok), 1)} ` +
          `(анкет: ${ok.length}). Средний уровень по шкале SUS — 68.`,
      )
    }
    if (bad.length) out.push('', `Не посчитаны (нужно 10 ответов от 1 до 5): ${bad.join(', ')}.`)
  }
  return out.join('\n').trim()
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const read = (p) => (existsSync(file(p)) ? parseCsv(readFileSync(file(p), 'utf8')) : [])
  const md = summarize(read('research/usability.csv'), read('research/sus.csv'))
  if (process.argv.includes('--write')) {
    const readme = readFileSync(file('README.md'), 'utf8')
    const re = /(<!-- research:start -->)[\s\S]*?(<!-- research:end -->)/
    if (!re.test(readme)) {
      console.error('В README.md нет меток <!-- research:start --> и <!-- research:end -->')
      process.exit(1)
    }
    writeFileSync(file('README.md'), readme.replace(re, `$1\n${md}\n$2`))
    console.log('README.md обновлён.')
  } else {
    console.log(md)
  }
}
