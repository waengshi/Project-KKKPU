// Геометрия «реки-маршрута»: одна и та же кривая в чате (SVG) и на постере (canvas)
export type Pt = [number, number]
type Seg = [Pt, Pt, Pt, Pt]

export const RIVER_W = 342
export const RIVER_H = 180
const SEGS: Seg[] = [
  [[16, 44], [86, 0], [124, 132], [190, 96]],
  [[190, 96], [256, 60], [268, 158], [326, 150]],
]
export const RIVER_D = 'M16 44 C86 0 124 132 190 96 C256 60 268 158 326 150'

function bez([a, b, c, d]: Seg, t: number): Pt {
  const u = 1 - t
  const k = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]
  return [k(0), k(1)]
}

/** Точки остановок вдоль реки: 1–3 места (маршрут профессии) или больше (прогулка по городу) */
export function stopPoints(n: number): Pt[] {
  if (n > 3) {
    return Array.from({ length: n }, (_, i) => {
      const p = 0.1 + (1.8 * i) / (n - 1) // от 0.1 до 1.9 по двум отрезкам реки
      return bez(SEGS[p < 1 ? 0 : 1], p < 1 ? p : p - 1)
    })
  }
  const at: [number, number][] = n >= 3 ? [[0, 0.1], [0, 1], [1, 0.92]] : n === 2 ? [[0, 0.14], [1, 0.9]] : [[0, 1]]
  return at.slice(0, Math.max(0, n)).map(([i, t]) => bez(SEGS[i], t))
}

/** Кривая как набор точек (для canvas) */
export function riverPoints(steps = 48): Pt[] {
  const out: Pt[] = []
  for (const s of SEGS) for (let i = 0; i <= steps; i++) out.push(bez(s, i / steps))
  return out
}
