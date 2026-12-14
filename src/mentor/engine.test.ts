import { describe, expect, it } from 'vitest'
import { bundledDataset as data } from '../data'
import { answer, buildRoute, initialState, INTERVIEW, pilotPayload, step, type Act, type MentorState } from './engine'
import { classify, norm } from './lexicon'
import { ageFromGrade, PATH_ORDER } from '../lib/quiz'

const act = (st: MentorState, a: Act) => step(st, { act: a, label: { ru: '-', kk: '-' } }, data).st
const say = (st: MentorState, text: string) => step(st, { text }, data)
const last = (st: MentorState) => st.msgs[st.msgs.length - 1]

describe('лексика', () => {
  it('сводит казахские буквы к русским', () => {
    expect(norm('Жастар сарайы ҚАЙДА?')).toBe('жастар сарайы кайда')
    expect(norm('ҰБТ')).toBe('убт')
  })
  it('узнаёт направления по словам на двух языках', () => {
    const top = (t: string) => PATH_ORDER.reduce((a, b) => (classify(t).scores[b] > classify(t).scores[a] ? b : a))
    expect(top('люблю чинить велик и собирать лего')).toBe('tech')
    expect(top('хочу работать с детьми')).toBe('care')
    expect(top('Семейде аспаздыққа қайда оқуға болады?')).toBe('food')
    expect(top('рисую и снимаю видео')).toBe('craft')
    expect(top('хочу продавать и вести блог')).toBe('biz')
    expect(classify('я готов, еду в школу').words).toEqual([])
  })
})

describe('разговор', () => {
  it('ведёт от приветствия до маршрута и анонимного ответа пилота', () => {
    let st = initialState()
    expect(last(st).chips?.length).toBe(2)
    st = act(st, { t: 'begin' })
    st = act(st, { t: 'grade', v: 9 })
    st = act(st, { t: 'clear', v: 2, phase: 'pre' })
    expect(st.stage).toBe('interview')
    for (const q of INTERVIEW) {
      const i = q.id === 'hours' ? 1 : q.opts.findIndex((o) => (o.w.tech ?? 0) > 0)
      st = act(st, { t: 'ans', q: q.id, i })
    }
    expect(st.stage).toBe('summary')
    expect(last(st).attach?.[0]).toEqual({ k: 'path', path: 'tech', main: true })
    st = act(st, { t: 'pick', path: 'tech' })
    expect(st.stops.length).toBeGreaterThan(0)
    st = act(st, { t: 'clear', v: 4, phase: 'post' })
    st = act(st, { t: 'will', v: 'one' })
    expect(st.stage).toBe('qa')
    expect(pilotPayload(st, 'ru')).toMatchObject({ grade: 9, path_id: 'tech', pre_clear: 2, post_clear: 4, will_do: 'one' })
  })

  it('понимает ответ своими словами и вопрос посреди разговора', () => {
    let st = act(act(act(initialState(), { t: 'begin' }), { t: 'grade', v: 10 }), { t: 'clear', v: 3, phase: 'pre' })
    st = say(st, 'люблю рисовать и снимать видео').st
    expect(st.qi).toBe(1)
    expect(st.scores.craft).toBeGreaterThan(0)
    const before = st.qi
    st = say(st, 'а где Дворец молодёжи?').st
    expect(st.qi).toBe(before)
    expect(st.msgs.some((m) => m.attach?.some((a) => a.k === 'orgs' && a.ids.includes('palace-of-youth')))).toBe(true)
    expect(last(st).prompt).toBe(true)
  })

  it('на вопрос не по теме честно говорит, что помогает только с профессиями', () => {
    const qa = act(initialState(), { t: 'qa' })
    const r = say(qa, 'какая завтра погода в Токио').st
    expect(last(r).text.ru).toContain('помогаю с одним')
  })
})

describe('ответы', () => {
  const st = initialState()
  const a = (t: string) => answer(t, data, st)
  it('находит места по названию', () => {
    expect(a('Где Дворец молодёжи?').attach).toEqual([{ k: 'orgs', ids: ['palace-of-youth'] }])
    expect(a('Жастар сарайы қайда?').attach).toEqual([{ k: 'orgs', ids: ['palace-of-youth'] }])
    expect(a('телефон Шакарим университета').attach?.[0]).toEqual({ k: 'orgs', ids: ['shakarim-university'] })
  })
  it('отвечает по темам', () => {
    expect(a('Сколько платят в области Абай?').attach?.[0]).toEqual({ k: 'stats' })
    expect(a('ҰБТ деген не?').attach?.[0].k).toBe('links')
    expect(a('где бесплатные курсы онлайн').known).toBe(true)
    expect(a('Как сказать родителям, кем хочу быть?').known).toBe(true)
    const cook = a('где в Семее учиться на повара')
    expect(cook.text.ru).toContain('Повар')
    expect(cook.attach?.[0]).toEqual({ k: 'orgs', ids: ['shakarim-university'] })
    expect(a('хочу что-то делать руками, люблю чинить').attach?.[0]).toEqual({ k: 'path', path: 'tech' })
  })
  it('на тревожные слова даёт линию доверия', () => {
    const r = a('меня травят в школе')
    expect(r.attach?.[0].k).toBe('links')
    expect(JSON.stringify(r.attach)).toContain('tel:150')
  })
})

describe('база знаний', () => {
  const st = initialState()
  const a = (t: string) => answer(t, data, st)
  it('рассказывает о профессиях на двух языках', () => {
    expect(a('кем работает программист?').text.ru).toContain('Программист')
    expect(a('Аспаз болғым келеді').text.kk).toContain('Аспаз')
    expect(a('хочу стать медсестрой').text.ru).toContain('Медсестра')
    const doc = a('как стать врачом')
    expect(doc.attach?.[0]).toMatchObject({ k: 'orgs' })
  })
  it('зарплата по профессии ведёт на вакансии этой профессии', () => {
    const r = a('Сколько получает повар?')
    expect(JSON.stringify(r.attach)).toContain(encodeURIComponent('повар'))
    expect(a('бағдарламашы қанша алады?').attach?.[0]).toEqual({ k: 'stats' })
  })
  it('отвечает на частые вопросы', () => {
    expect(a('колледж или университет, что лучше?').text.ru).toContain('Колледж')
    expect(a('что такое грант').text.ru).toContain('грант')
    expect(a('боюсь ошибиться с выбором').known).toBe(true)
    expect(a('что спросить на дне открытых дверей').text.ru).toContain('специальности')
  })
})

describe('город и работа', () => {
  const st = initialState()
  const a = (t: string) => answer(t, data, st)
  it('парки и прогулки ведут в раздел «Город»', () => {
    const r = a('куда сходить погулять в выходные?')
    expect(r.attach?.[0]).toMatchObject({ k: 'orgs' })
    expect(JSON.stringify(r.chips)).toContain('/city')
    expect(a('Демалыста қайда серуендеуге болады?').known).toBe(true)
  })
  it('находит места по названию', () => {
    expect(a('где подвесной мост').attach?.[0]).toEqual({ k: 'orgs', ids: ['suspension-bridge'] })
    expect(a('расскажи про монумент Сильнее смерти').attach?.[0]).toEqual({ k: 'orgs', ids: ['stronger-than-death'] })
  })
  it('работа для подростков: закон и вкладка «Работа»', () => {
    const r = a('где подработать подростку?')
    expect(r.text.ru).toContain('с 16 лет')
    expect(r.text.ru).toContain('24 часов')
    expect(JSON.stringify(r.chips)).toContain('/jobs')
    expect(JSON.stringify(r.attach)).toContain('region_id=10')
  })
  it('вопросы про возраст и часы работы тоже про закон', () => {
    for (const q of ['сколько часов можно работать в 15 лет', 'со скольки лет можно работать?', 'можно ли мне работать в 14', '15 жаста жұмыс істеуге бола ма?', 'Неше жастан жұмыс істеуге болады?']) {
      expect(a(q).text.ru, q).toContain('24 часов')
    }
    expect(a('кем работает программист?').text.ru).toContain('Программист')
  })
  it('маршрут профессии не уводит в парки и достопримечательности', () => {
    for (const p of ['tech', 'food', 'craft', 'care', 'biz'] as const) {
      const ids = buildRoute(data, p, 15)
      for (const id of ids) {
        const o = data.organizations.find((x) => x.id === id)!
        expect(['park', 'sight']).not.toContain(o.category)
      }
    }
  })
  it('представляется как BAGYT и честно говорит, что это не нейросеть', () => {
    const r = a('ты кто?')
    expect(r.text.ru).toContain('BAGYT')
    expect(r.text.ru).toContain('не нейросеть')
  })
})

describe('маршрут', () => {
  it('для каждого направления и класса — места этого направления, по возрасту, без повторов', () => {
    for (const p of PATH_ORDER) {
      for (const g of [8, 9, 10, 11]) {
        const age = ageFromGrade(g)
        const ids = buildRoute(data, p, age)
        expect(ids.length).toBeGreaterThan(0)
        expect(new Set(ids).size).toBe(ids.length)
        for (const id of ids) {
          const o = data.organizations.find((x) => x.id === id)!
          expect(o.paths).toContain(p)
          expect(!o.minAge || o.minAge <= age).toBe(true)
        }
      }
    }
  })
})
