/**
 * Постер маршрута для сторис (1080×1920 PNG), рисуется в браузере на canvas.
 * Модуль грузится только по нажатию кнопки. Никаких данных о школьнике на постере нет.
 */
import type { Dataset, Lang, Organization, PathId } from '../lib/types'
import { RIVER_H, RIVER_W, riverPoints, stopPoints } from './river'
import { UI, routeSteps } from './parts'
import { IS_APP, shareFileNative } from '../lib/native'

const C = { paper: '#F4EFE4', ink: '#1B2430', ink2: '#4B5664', river: '#1F6E9C', band: '#D3E4EE', ochre: '#B07A1F', line: '#D9D0BF' }
const SERIF = 'Literata, Georgia, serif'
const SANS = '"Golos Text", system-ui, sans-serif'
const W = 1080
const H = 1920
const PAD = 84

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w
    if (ctx.measureText(next).width <= maxW) { cur = next; continue }
    if (cur) lines.push(cur)
    cur = w
    if (lines.length === maxLines) break
  }
  if (lines.length < maxLines && cur) lines.push(cur)
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1]
    while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1)
    lines[maxLines - 1] = last.replace(/[\s,.;:]+$/, '') + '…'
  }
  return lines
}

// Узор «қошқар мүйіз» (бараньи рога) — тот же, что в подвале сайта
const HORN = new Path2D('M20 20V12C20 6 14 4 10 6C7 8 8 12 11 12C13 12 13 10 12 9M20 12C20 6 26 4 30 6C33 8 32 12 29 12C27 12 27 10 28 9')

function ornament(ctx: CanvasRenderingContext2D, y: number) {
  ctx.save()
  ctx.strokeStyle = C.ochre
  ctx.lineWidth = 1.6
  ctx.lineCap = 'round'
  const s = 1.8
  const unit = 40 * s
  const count = Math.floor((W - PAD * 2) / unit)
  const x0 = (W - count * unit) / 2
  for (let i = 0; i < count; i++) {
    ctx.setTransform(s, 0, 0, s, x0 + i * unit, y)
    ctx.stroke(HORN)
  }
  ctx.restore()
}

export async function renderPoster(o: { data: Dataset; path: PathId; stops: string[]; lang: Lang }): Promise<Blob> {
  const { data, path, stops, lang } = o
  const ui = UI[lang]
  const p = data.paths.find((x) => x.id === path)
  const orgs = stops.map((id) => data.organizations.find((x) => x.id === id)).filter(Boolean) as Organization[]

  // Шрифты страницы: ждём, пока загрузятся, но не дольше 3 секунд
  if (document.fonts) {
    await Promise.race([
      Promise.all([document.fonts.load(`600 100px ${SERIF}`), document.fonts.load(`600 40px ${SANS}`), document.fonts.load(`400 34px ${SANS}`)]),
      new Promise((r) => setTimeout(r, 3000)),
    ])
  }

  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const ctx = cv.getContext('2d')
  if (!ctx) throw new Error('no canvas')

  ctx.fillStyle = C.paper
  ctx.fillRect(0, 0, W, H)

  let y = 120
  ctx.fillStyle = C.ink2
  ctx.font = `600 32px ${SANS}`
  ctx.fillText('YOUTHERA · СЕМЕЙ', PAD, y)

  y += 120
  ctx.fillStyle = C.ink
  ctx.font = `600 104px ${SERIF}`
  ctx.fillText(lang === 'kk' ? 'Менің маршрутым' : 'Мой маршрут', PAD, y)

  ctx.fillStyle = C.river
  ctx.font = `600 64px ${SERIF}`
  for (const line of wrap(ctx, p?.name[lang] ?? '', W - PAD * 2, 2)) { y += 84; ctx.fillText(line, PAD, y) }

  // Река
  const scale = (W - PAD * 2) / RIVER_W
  const top = y + 40
  const tx = (x: number) => PAD + x * scale
  const ty = (v: number) => top + v * scale
  const pts = riverPoints()
  const trace = () => { ctx.beginPath(); pts.forEach(([x, v], i) => (i ? ctx.lineTo(tx(x), ty(v)) : ctx.moveTo(tx(x), ty(v)))) }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  trace(); ctx.strokeStyle = C.band; ctx.lineWidth = 52; ctx.stroke()
  trace(); ctx.strokeStyle = C.river; ctx.lineWidth = 6; ctx.setLineDash([18, 18]); ctx.stroke(); ctx.setLineDash([])
  stopPoints(orgs.length).forEach(([x, v], i) => {
    ctx.beginPath(); ctx.arc(tx(x), ty(v), 40, 0, Math.PI * 2); ctx.fillStyle = C.ink; ctx.fill()
    ctx.fillStyle = C.paper; ctx.font = `600 40px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), tx(x), ty(v) + 14); ctx.textAlign = 'left'
  })
  y = top + RIVER_H * scale + 40

  // Места
  ctx.fillStyle = C.ochre
  ctx.font = `600 30px ${SANS}`
  ctx.fillText(ui.places.toUpperCase(), PAD, y)
  y += 16
  orgs.forEach((org, i) => {
    ctx.font = `600 38px ${SANS}`
    const lines = wrap(ctx, org.name[lang], W - PAD * 2 - 70, 2)
    y += 56
    ctx.fillStyle = C.river
    ctx.fillText(`${i + 1}`, PAD, y)
    ctx.fillStyle = C.ink
    lines.forEach((l, j) => ctx.fillText(l, PAD + 70, y + j * 48))
    y += (lines.length - 1) * 48
  })

  // Шаги
  y += 76
  ctx.fillStyle = C.ochre
  ctx.font = `600 30px ${SANS}`
  ctx.fillText(ui.steps.toUpperCase(), PAD, y)
  y += 10
  for (const s of routeSteps(data, path, lang)) {
    y += 54
    ctx.fillStyle = C.ink2
    ctx.font = `600 30px ${SANS}`
    ctx.fillText(s.week, PAD, y)
    ctx.fillStyle = C.ink
    ctx.font = `400 34px ${SANS}`
    const lines = wrap(ctx, s.title, W - PAD * 2 - 250, 2)
    lines.forEach((l, j) => ctx.fillText(l, PAD + 250, y + j * 44))
    y += (lines.length - 1) * 44
    if (y > H - 300) break
  }

  ornament(ctx, H - 230)
  ctx.fillStyle = C.ink2
  ctx.font = `500 30px ${SANS}`
  ctx.fillText('youthera-semey.onrender.com', PAD, H - 110)

  return new Promise((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'))
}

/** Поделиться постером (телефон) или скачать файл (компьютер) */
export async function sharePoster(o: { data: Dataset; path: PathId; stops: string[]; lang: Lang }) {
  const blob = await renderPoster(o)
  const file = new File([blob], `youthera-${o.path}.png`, { type: 'image/png' })
  if (IS_APP) return shareFileNative(file, 'YouthEra · Семей')
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'YouthEra · Семей' })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
