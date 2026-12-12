import type { Opportunity, PathId, Text } from './types'

// Порядок важен: при равных баллах побеждает направление выше в списке
export const PATH_ORDER: PathId[] = ['tech', 'food', 'craft', 'care', 'biz']

export interface QuizOption {
  t: Text
  w?: Partial<Record<PathId, number>>
  hours?: number
}
export interface QuizQuestion {
  id: string
  type?: 'hours'
  q: Text
  opts: QuizOption[]
}

// Вопросы. w — баллы, которые ответ добавляет направлениям. Вопрос про время баллов не даёт, он фильтрует.
export const QUIZ: QuizQuestion[] = [
  { id: 'hands',
    q: { ru: 'Что тебе нравится делать руками?', kk: 'Қолмен не істегенді ұнатасың?' },
    opts: [
      { t: { ru: 'Чинить и собирать', kk: 'Жөндеу және құрастыру' }, w: { tech: 3 } },
      { t: { ru: 'Готовить и печь', kk: 'Тамақ пісіру және наубайшылық' }, w: { food: 3 } },
      { t: { ru: 'Рисовать, шить, мастерить', kk: 'Сурет салу, тігу, қолөнер' }, w: { craft: 3 } },
      { t: { ru: 'Ничего из этого', kk: 'Ешқайсысы' }, w: {} } ] },
  { id: 'people',
    q: { ru: 'С кем тебе легче работать?', kk: 'Кіммен жұмыс істеу саған жеңілірек?' },
    opts: [
      { t: { ru: 'С людьми', kk: 'Адамдармен' }, w: { care: 2, food: 1, biz: 1 } },
      { t: { ru: 'С техникой и цифрами', kk: 'Техникамен және сандармен' }, w: { tech: 2, biz: 1 } },
      { t: { ru: 'Один, в тишине', kk: 'Жалғыз, тыныштықта' }, w: { craft: 2, tech: 1 } },
      { t: { ru: 'По-разному', kk: 'Әртүрлі' }, w: {} } ] },
  { id: 'value',
    q: { ru: 'Что для тебя важнее?', kk: 'Сен үшін не маңыздырақ?' },
    opts: [
      { t: { ru: 'Помогать другим', kk: 'Басқаларға көмектесу' }, w: { care: 3 } },
      { t: { ru: 'Своё дело', kk: 'Өз ісім' }, w: { biz: 3 } },
      { t: { ru: 'Видеть готовый результат', kk: 'Дайын нәтижені көру' }, w: { craft: 1, tech: 1, food: 1 } },
      { t: { ru: 'Стабильный заработок', kk: 'Тұрақты табыс' }, w: { tech: 1, care: 1, biz: 1 } } ] },
  { id: 'learn',
    q: { ru: 'Как тебе проще учиться?', kk: 'Саған қалай оқыған оңай?' },
    opts: [
      { t: { ru: 'Смотреть и повторять', kk: 'Қарап, қайталап' }, w: { food: 2, craft: 2 } },
      { t: { ru: 'Читать и разбираться самому', kk: 'Оқып, өзім түсініп' }, w: { tech: 2, biz: 1 } },
      { t: { ru: 'Спрашивать и обсуждать', kk: 'Сұрап, талқылап' }, w: { care: 2, biz: 2 } },
      { t: { ru: 'Пробовать и ошибаться', kk: 'Байқап, қателесіп' }, w: { tech: 1, food: 1, craft: 1 } } ] },
  { id: 'hours', type: 'hours',
    q: { ru: 'Сколько времени в неделю ты можешь выделить?', kk: 'Аптасына қанша уақыт бөле аласың?' },
    opts: [
      { t: { ru: 'До 2 часов', kk: '2 сағатқа дейін' }, hours: 2 },
      { t: { ru: 'До 5 часов', kk: '5 сағатқа дейін' }, hours: 5 },
      { t: { ru: 'До 10 часов', kk: '10 сағатқа дейін' }, hours: 10 } ] },
]

export type Answers = Record<string, number | undefined>

// 8 класс ≈ 14 лет, 9 ≈ 15, 10 ≈ 16, 11 ≈ 17
export const ageFromGrade = (grade: number) => grade + 6

// Сколько часов в неделю у человека (из ответа на последний вопрос; по умолчанию 5)
export function hoursFromAnswers(answers: Answers): number {
  const q = QUIZ.find((x) => x.id === 'hours')!
  const i = answers.hours
  return i != null && q.opts[i] ? q.opts[i].hours ?? 5 : 5
}

// Баллы по направлениям: складываем веса выбранных ответов
export function scorePaths(answers: Answers): Record<PathId, number> {
  const s: Record<PathId, number> = { tech: 0, food: 0, craft: 0, care: 0, biz: 0 }
  for (const q of QUIZ) {
    if (q.type === 'hours') continue
    const i = answers[q.id]
    if (i == null || !q.opts[i]) continue
    const w = q.opts[i].w || {}
    for (const k of Object.keys(w) as PathId[]) s[k] += w[k] ?? 0
  }
  return s
}

export interface Ranked {
  explore: boolean
  items: { id: PathId; score: number; fit: 'high' | 'mid' }[]
}

// Топ-3 направления. Если все баллы нули («ничего не нравится») — предлагаем три «разведки».
export function rankPaths(answers: Answers): Ranked {
  const s = scorePaths(answers)
  const order = [...PATH_ORDER].sort((a, b) => s[b] - s[a] || PATH_ORDER.indexOf(a) - PATH_ORDER.indexOf(b))
  const top = s[order[0]]
  if (top === 0) {
    return { explore: true, items: (['tech', 'food', 'care'] as PathId[]).map((id) => ({ id, score: 0, fit: 'mid' })) }
  }
  return {
    explore: false,
    items: order.slice(0, 3).map((id) => ({ id, score: s[id], fit: s[id] >= 0.7 * top ? 'high' : 'mid' })),
  }
}

// Подбор возможностей по возрасту и времени: лучшая доступная сейчас и первая, что откроется позже.
// Проверенные записи идут раньше демонстрационных.
export function pickOpportunities(all: Opportunity[], path: PathId, age: number, hours: number) {
  const rank = (o: Opportunity) => (o.status === 'demo' ? 1 : 0)
  const list = all.filter((o) => o.path === path)
  const fits = list.filter((o) => o.minAge <= age && o.hours <= hours).sort((a, b) => rank(a) - rank(b))
  const byAge = list.filter((o) => o.minAge <= age).sort((a, b) => a.hours - b.hours)
  const best = fits[0] || byAge[0] || list[0] || null
  const later = list.filter((o) => o.minAge > age).sort((a, b) => a.minAge - b.minAge)[0] || null
  return { best, later, fits }
}
