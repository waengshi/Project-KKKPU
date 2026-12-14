/**
 * BAGYT — собственный помощник проекта: правила, база знаний (knowledge.ts) и проверенные данные сайта.
 * Без нейросети и внешних сервисов: работает прямо в браузере, бесплатно, в том числе на слабых телефонах.
 * Здесь только чистая логика: состояние разговора → новое состояние. Интерфейс в Chat.tsx,
 * хранение и отправка ответов пилота — в MentorContext.tsx.
 */
import type { CategoryId, Dataset, Organization, PathId, RegionalStat, Text } from '../lib/types'
import { PATH_ORDER, ageFromGrade } from '../lib/quiz'
import { TOPIC, classify, findOrgs, has, looksLikeQuestion, parseNumber } from './lexicon'
import { FAQ, PROFESSIONS, type Profession } from './knowledge'

export type Will = 'all' | 'one' | 'none'
export type Act =
  | { t: 'begin' }
  | { t: 'qa' }
  | { t: 'grade'; v: number }
  | { t: 'clear'; v: number; phase: 'pre' | 'post' }
  | { t: 'ans'; q: string; i: number }
  | { t: 'pick'; path: PathId }
  | { t: 'paths' }
  | { t: 'ask'; text: Text }
  | { t: 'will'; v: Will }
  | { t: 'restart' }
  | { t: 'nav'; to: string }

export interface Chip { label: Text; act: Act }
export interface LinkItem { label: Text; url: string }
export type Attach =
  | { k: 'path'; path: PathId; main?: boolean }
  | { k: 'route'; path: PathId; stops: string[] }
  | { k: 'stats' }
  | { k: 'orgs'; ids: string[] }
  | { k: 'links'; items: LinkItem[] }

export interface Msg {
  id: number
  from: 'bot' | 'me'
  text: Text
  chips?: Chip[]
  attach?: Attach[]
  /** вопрос, на который ждём ответа: его повторяем, если ответ не поняли */
  prompt?: boolean
  /** под сообщением показать статус отправки анонимного ответа пилота */
  pilot?: boolean
}

export type Stage = 'intro' | 'grade' | 'pre' | 'interview' | 'summary' | 'post' | 'will' | 'qa'

export interface MentorState {
  v: 2
  stage: Stage
  qi: number
  grade: number | null
  hours: number
  preClear: number | null
  postClear: number | null
  will: Will | null
  scores: Record<PathId, number>
  words: string[]
  path: PathId | null
  stops: string[]
  msgs: Msg[]
  nextId: number
}

const T = (ru: string, kk: string): Text => ({ ru, kk })
const zero = (): Record<PathId, number> => ({ tech: 0, food: 0, craft: 0, care: 0, biz: 0 })

// ---------- вопросы разговора ----------
interface Opt { t: Text; w: Partial<Record<PathId, number>>; re: Text; hours?: number }
interface Question { id: string; q: Text; opts: Opt[] }

export const INTERVIEW: Question[] = [
  {
    id: 'weekend',
    q: T('Представь свободную субботу. Чем бы ты занялся, если бы никто не мешал? Можно выбрать или написать своими словами.',
      'Бос сенбіні елестетші. Ешкім кедергі жасамаса, немен айналысар едің? Таңдауға немесе өз сөзіңмен жазуға болады.'),
    opts: [
      { t: T('Что-нибудь чинил или собирал', 'Бірдеңе жөндеп не құрастырар едім'), w: { tech: 3 },
        re: T('Руки и голова вместе: такое ценят везде.', 'Қол мен ақыл бірге: мұны барлық жерде бағалайды.') },
      { t: T('Готовил что-то вкусное', 'Дәмді бірдеңе пісірер едім'), w: { food: 3 },
        re: T('Вкусно кормить людей — это профессия, и даже не одна.', 'Адамдарды дәмді тамақтандыру — мамандық, тіпті бірнешеу.') },
      { t: T('Рисовал, снимал или мастерил', 'Сурет салар, түсірер не бірдеңе жасар едім'), w: { craft: 3 },
        re: T('Записал: тебе важно создавать своё.', 'Жазып алдым: саған өзіңдікін жасау маңызды.') },
      { t: T('Был бы с людьми, кому-то помогал', 'Адамдармен бірге болып, біреуге көмектесер едім'), w: { care: 3 },
        re: T('Умение быть рядом с людьми встречается реже, чем кажется.', 'Адамдардың қасында бола білу ойлағаннан да сирек кездеседі.') },
      { t: T('Придумывал, как заработать', 'Қалай ақша табуды ойлар едім'), w: { biz: 3 },
        re: T('Предпринимательская жилка — отмечу.', 'Кәсіпкерлік қабілет — белгілеп қоямын.') },
    ],
  },
  {
    id: 'praise',
    q: T('За что тебя чаще всего хвалят?', 'Сені көбіне не үшін мақтайды?'),
    opts: [
      { t: T('Руки растут откуда надо', 'Қолым епті'), w: { tech: 2, craft: 1 }, re: T('Это видно сразу.', 'Бұл бірден көрінеді.') },
      { t: T('Умею выслушать и поддержать', 'Тыңдап, қолдау көрсете аламын'), w: { care: 3 }, re: T('Это редкое качество.', 'Бұл сирек қасиет.') },
      { t: T('За вкус и фантазию', 'Талғамым мен қиялым үшін'), w: { craft: 2, food: 1 },
        re: T('Фантазия пригодится и в дизайне, и на кухне.', 'Қиял дизайнда да, асүйде де керек.') },
      { t: T('Договорюсь с кем угодно', 'Кез келген адаммен келісе аламын'), w: { biz: 2, care: 1 },
        re: T('Договариваться — это суперсила.', 'Келісе білу — үлкен күш.') },
      { t: T('За терпение и аккуратность', 'Шыдамдылығым мен ұқыптылығым үшін'), w: { tech: 1, food: 1, care: 1 },
        re: T('Аккуратность нужна почти в любой работе.', 'Ұқыптылық кез келген жұмыста керек.') },
    ],
  },
  {
    id: 'people',
    q: T('С кем или с чем тебе легче работать?', 'Кіммен немесе немен жұмыс істеу саған жеңілірек?'),
    opts: [
      { t: T('С людьми', 'Адамдармен'), w: { care: 2, food: 1, biz: 1 }, re: T('Понял: люди тебя заряжают.', 'Түсіндім: адамдар саған күш береді.') },
      { t: T('С техникой и цифрами', 'Техникамен және сандармен'), w: { tech: 2, biz: 1 }, re: T('Логика и точность — записал.', 'Логика мен дәлдік — жазып алдым.') },
      { t: T('С материалами: ткань, краски, продукты', 'Материалдармен: мата, бояу, азық'), w: { craft: 2, food: 2 },
        re: T('Нравится, когда результат можно потрогать.', 'Нәтижені ұстап көруге болғаны ұнайды екен.') },
      { t: T('Один, в тишине', 'Жалғыз, тыныштықта'), w: { craft: 1, tech: 1 }, re: T('Тишина — тоже рабочий инструмент.', 'Тыныштық та — жұмыс құралы.') },
    ],
  },
  {
    id: 'value',
    q: T('Что для тебя главное в будущей работе?', 'Болашақ жұмысыңда сен үшін ең бастысы не?'),
    opts: [
      { t: T('Помогать другим', 'Басқаларға көмектесу'), w: { care: 3 }, re: T('Это про смысл. Хорошо.', 'Бұл мағына туралы. Жақсы.') },
      { t: T('Своё дело', 'Өз ісім'), w: { biz: 3 }, re: T('Хочешь быть сам себе начальником — запомню.', 'Өзіңе өзің бастық болғың келеді — есте сақтаймын.') },
      { t: T('Видеть готовый результат', 'Дайын нәтижені көру'), w: { craft: 1, tech: 1, food: 1 },
        re: T('Результат своими руками — понятная радость.', 'Өз қолыңмен жасалған нәтиже — түсінікті қуаныш.') },
      { t: T('Стабильный доход', 'Тұрақты табыс'), w: { tech: 1, care: 1, biz: 1 },
        re: T('Здраво. Официальные цифры покажу в конце.', 'Ақылға қонымды. Ресми сандарды соңында көрсетемін.') },
    ],
  },
  {
    id: 'hours',
    q: T('И последнее: сколько часов в неделю ты готов пробовать новое?', 'Соңғы сұрақ: аптасына жаңа нәрсені байқап көруге қанша сағат бөле аласың?'),
    opts: [
      { t: T('1–2 часа', '1–2 сағат'), w: {}, hours: 2, re: T('Немного, но регулярно — это лучше, чем много один раз.', 'Аз, бірақ тұрақты — бір рет көптен жақсы.') },
      { t: T('3–5 часов', '3–5 сағат'), w: {}, hours: 5, re: T('Отлично, этого хватит на все три шага.', 'Тамаша, бұл үш қадамға да жетеді.') },
      { t: T('Больше 5', '5-тен көп'), w: {}, hours: 10, re: T('Серьёзно настроен. Тогда добавлю места посерьёзнее.', 'Байыпты екенсің. Онда байыптырақ орындар қосамын.') },
    ],
  },
]

// ---------- маленькие помощники ----------
function push(st: MentorState, from: Msg['from'], text: Text, extra: Partial<Msg> = {}): MentorState {
  return { ...st, msgs: [...st.msgs, { id: st.nextId, from, text, ...extra }], nextId: st.nextId + 1 }
}
const bot = (st: MentorState, text: Text, extra: Partial<Msg> = {}) => push(st, 'bot', text, extra)

const pathName = (data: Dataset, id: PathId): Text => data.paths.find((p) => p.id === id)?.name ?? T(id, id)
const fill = (t: Text, vars: Record<string, Text | string | number>): Text => {
  const one = (s: string, lang: 'ru' | 'kk') =>
    s.replace(/\{(\w+)\}/g, (_, k) => {
      const v = vars[k]
      return v == null ? '' : typeof v === 'object' ? v[lang] : String(v)
    })
  return { ru: one(t.ru, 'ru'), kk: one(t.kk, 'kk') }
}

const money = (v?: number) => (v ? new Intl.NumberFormat('ru-RU').format(v).replace(/ /g, ' ') : '—')
export function statOf(data: Dataset, indicator: RegionalStat['indicator'], region: 'abai' | 'astana' | 'almaty') {
  return data.stats.find((s) => s.indicator === indicator && s.id.includes(region))
}

const HH_SEMEY = 'https://hh.kz/search/vacancy?area=185'
const LINKS = {
  hh: (q?: string): LinkItem => ({ label: T('Вакансии в Семее на hh.kz', 'hh.kz-тегі Семей бос орындары'), url: q ? `${HH_SEMEY}&text=${encodeURIComponent(q)}` : HH_SEMEY }),
  enbek: { label: T('Электронная биржа труда Enbek.kz', 'Enbek.kz электрондық еңбек биржасы'), url: 'https://www.enbek.kz/ru' },
  skills: { label: T('Skills Enbek: бесплатные курсы', 'Skills Enbek: тегін курстар'), url: 'https://skills.enbek.kz' },
  bilim: { label: T('BilimLand: уроки для школьников', 'BilimLand: оқушыларға сабақтар'), url: 'https://bilimland.kz' },
  ntc: { label: T('Национальный центр тестирования', 'Ұлттық тестілеу орталығы'), url: 'https://testcenter.kz' },
  probEnt: { label: T('Пробное ЕНТ онлайн (бесплатно)', 'ҰБТ сынақ тесті онлайн (тегін)'), url: 'https://prob-ent.testcenter.kz' },
  tel150: { label: T('150 — линия доверия для детей и молодёжи', '150 — балалар мен жастарға сенім телефоны'), url: 'tel:150' },
  tel112: { label: T('112 — экстренные службы', '112 — шұғыл қызметтер'), url: 'tel:112' },
  enbekTeen: { label: T('Enbek.kz: работа для школьников, область Абай', 'Enbek.kz: оқушыларға жұмыс, Абай облысы'), url: 'https://www.enbek.kz/ru/search/vacancy?tag=school&region_id=10' },
  qyzmet: { label: T('Qyzmet: Семей, без опыта и для студентов', 'Qyzmet: Семей, тәжірибесіз және студенттерге'), url: 'https://qyzmet.kz/vacansii?l=%D0%A1%D0%B5%D0%BC%D0%B5%D0%B9&jt=for_students,no_experience,with_training' },
  hhNoExp: { label: T('hh.kz: Семей, без опыта', 'hh.kz: Семей, тәжірибесіз'), url: 'https://hh.kz/search/vacancy?area=185&experience=noExperience' },
}

const AGREE = ['=да', 'давай', '=ок', '=ok', 'поехали', 'конечно', 'начнем', 'начать', '=иа', 'жарайды', 'кеттик', 'бастайык', 'сойлесейик', 'хочу']

// ---------- вопросы-подсказки ----------
const SAMPLES: Text[] = [
  T('Где в Семее учиться на повара?', 'Семейде аспаздыққа қайда оқуға болады?'),
  T('Сколько платят в области Абай?', 'Абай облысында қанша жалақы төлейді?'),
  T('Что такое ЕНТ и как поступить?', 'ҰБТ деген не және қалай түсуге болады?'),
  T('Где Дворец молодёжи?', 'Жастар сарайы қайда?'),
  T('Как сказать родителям, кем хочу быть?', 'Ата-анама кім болғым келетінін қалай айтамын?'),
]
const askChip = (text: Text): Chip => ({ label: text, act: { t: 'ask', text } })
const beginChip: Chip = { label: T('Поговорить о профессии', 'Мамандық туралы сөйлесу'), act: { t: 'begin' } }

function qaChips(st: MentorState, n = 3): Chip[] {
  const chips = SAMPLES.slice(0, n).map(askChip)
  return st.path ? chips : [beginChip, ...chips]
}

// ---------- шаги разговора ----------
function intro(st: MentorState): MentorState {
  return bot(st, T(
    'Сәлем! Я BAGYT. По-казахски «бағыт» — это «направление». Помогаю понять, какое направление тебе ближе, и прокладываю маршрут по реальным местам Семея. Ещё подскажу, где подработать подростку и куда сходить в городе. Поговорим? Это минуты три, без регистрации.',
    'Сәлем! Мен — BAGYT. Саған қай бағыт жақын екенін түсінуге көмектесіп, Семейдің нақты орындары бойынша маршрут саламын. Жасөспірімге қай жерде қосымша жұмыс табуға болатынын және қалада қайда баруға болатынын да айтамын. Сөйлесеміз бе? Үш минуттай, тіркелусіз.',
  ), {
    prompt: true,
    chips: [
      { label: T('Давай поговорим', 'Сөйлесейік'), act: { t: 'begin' } },
      { label: T('Сначала спрошу', 'Алдымен сұрайын'), act: { t: 'qa' } },
    ],
  })
}

function askGrade(st: MentorState): MentorState {
  return bot({ ...st, stage: 'grade' }, T('Сначала коротко про тебя. В каком ты классе?', 'Алдымен өзің туралы қысқаша. Нешінші сыныпта оқисың?'), {
    prompt: true,
    chips: [8, 9, 10, 11].map((g) => ({ label: T(`${g} класс`, `${g}-сынып`), act: { t: 'grade', v: g } as Act })),
  })
}

function clearChips(phase: 'pre' | 'post'): Chip[] {
  return [
    ...[1, 2, 3, 4, 5].map((v) => ({ label: T(String(v), String(v)), act: { t: 'clear', v, phase } as Act })),
    { label: T('Пропустить', 'Өткізу'), act: { t: 'clear', v: 0, phase } },
  ]
}

function askPre(st: MentorState): MentorState {
  return bot({ ...st, stage: 'pre' }, T(
    'Насколько тебе сейчас понятно, что делать дальше, чтобы выбрать профессию? 1 — совсем туман, 5 — всё ясно.',
    'Мамандық таңдау үшін әрі қарай не істеу керегі қазір қаншалықты түсінікті? 1 — мүлде тұман, 5 — бәрі анық.',
  ), { prompt: true, chips: clearChips('pre') })
}

function askQ(st: MentorState, qi: number): MentorState {
  const q = INTERVIEW[qi]
  return bot({ ...st, stage: 'interview', qi }, q.q, {
    prompt: true,
    chips: q.opts.map((o, i) => ({ label: o.t, act: { t: 'ans', q: q.id, i } as Act })),
  })
}

export function ranking(scores: Record<PathId, number>): PathId[] {
  return [...PATH_ORDER].sort((a, b) => scores[b] - scores[a] || PATH_ORDER.indexOf(a) - PATH_ORDER.indexOf(b))
}

const pathChips = (data: Dataset): Chip[] =>
  PATH_ORDER.map((id) => ({ label: pathName(data, id), act: { t: 'pick', path: id } as Act }))

function summarize(st: MentorState, data: Dataset): MentorState {
  st = { ...st, stage: 'summary' }
  const order = ranking(st.scores)
  const [a, b] = order
  if (st.scores[a] === 0) {
    return bot(st, T(
      'Пока не вижу явного направления. Это нормально: интерес часто появляется, когда пробуешь. Выбери, с чего начать разведку, и я построю маршрут.',
      'Әзірге нақты бағыт көрінбейді. Бұл қалыпты: қызығушылық көбіне байқап көргенде пайда болады. Барлауды неден бастайтыныңды таңда, мен маршрут құрамын.',
    ), { prompt: true, chips: pathChips(data) })
  }
  const close = st.scores[b] > 0 && st.scores[b] >= 0.7 * st.scores[a]
  const heard = st.words.length
    ? fill(T('Ты сам написал: {w}. ', 'Өзің жаздың: {w}. '), { w: st.words.slice(0, 3).map((w) => `«${w}»`).join(', ') })
    : T('', '')
  const main = close
    ? fill(T('Сложил твои ответы. Ближе всего тебе «{a}», и почти так же — «{b}».', 'Жауаптарыңды қостым. Саған ең жақыны — «{a}», дәл соның қасында — «{b}».'), { a: pathName(data, a), b: pathName(data, b) })
    : fill(T('Сложил твои ответы. Ближе всего тебе «{a}».', 'Жауаптарыңды қостым. Саған ең жақыны — «{a}».'), { a: pathName(data, a) })
  const chips: Chip[] = [
    { label: T('Да, строим маршрут', 'Иә, маршрут құрайық'), act: { t: 'pick', path: a } },
    { label: fill(T('Скорее «{b}»', 'Көбірек «{b}»'), { b: pathName(data, b) }), act: { t: 'pick', path: b } },
    { label: T('Все направления', 'Барлық бағыттар'), act: { t: 'paths' } },
  ]
  return bot(st, { ru: heard.ru + main.ru, kk: heard.kk + main.kk }, {
    prompt: true,
    attach: [{ k: 'path', path: a, main: true }, ...(close ? [{ k: 'path', path: b } as Attach] : [])],
    chips,
  })
}

// ---------- маршрут по городу ----------
const statusRank = (o: Organization) => (o.status === 'verified' ? 0 : o.status === 'official' ? 1 : 2)
const fitsAge = (o: Organization, age: number) => (!o.minAge || o.minAge <= age) && (!o.maxAge || o.maxAge >= age)

/**
 * До трёх мест в Семее для направления: сначала куда легко прийти (кружок, музей, библиотека),
 * потом где учиться (колледж, университет), потом ещё одно место другого типа.
 * Только места, которые в данных связаны с этим направлением и подходят по возрасту.
 */
export function buildRoute(data: Dataset, path: PathId, age: number): string[] {
  // Парки и достопримечательности — для прогулок, не для маршрута профессии
  const pool = data.organizations.filter((o) => o.paths.includes(path) && fitsAge(o, age) && o.category !== 'park' && o.category !== 'sight')
  const by = (cats: CategoryId[]) => pool.filter((o) => cats.includes(o.category)).sort((a, b) => statusRank(a) - statusRank(b) || a.id.localeCompare(b.id))
  const tryOut = by(['youth', 'culture'])
  const learn = by(['college', 'university'])
  const city = by(['city'])
  const picked: Organization[] = []
  const take = (list: Organization[]) => {
    const o = list.find((x) => !picked.includes(x) && !picked.some((p) => p.category === x.category))
      ?? list.find((x) => !picked.includes(x))
    if (o) picked.push(o)
  }
  take(tryOut)
  take(learn)
  take(learn.some((x) => !picked.includes(x)) ? learn : tryOut.length > 1 ? tryOut : city)
  if (picked.length < 3) take(city)
  if (picked.length < 3) take(pool)
  return picked.slice(0, 3).map((o) => o.id)
}

/** Что сделать на месте — по типу места, без обещаний конкретных программ */
export function stopAction(o: Organization): Text {
  if (o.category === 'university') return T('Узнай про специальности и день открытых дверей на официальном сайте или в приёмной комиссии.', 'Мамандықтар мен ашық есік күнін ресми сайттан немесе қабылдау комиссиясынан біл.')
  if (o.category === 'college') return T('Спроси в приёмной комиссии про специальности и день открытых дверей.', 'Қабылдау комиссиясынан мамандықтар мен ашық есік күнін сұра.')
  if (o.category === 'youth') return T('Спроси, какие кружки и секции есть для твоего возраста.', 'Жасыңа сай қандай үйірмелер мен секциялар бар екенін сұра.')
  if (o.category === 'city') return T('Посмотри молодёжные программы города на официальном сайте.', 'Қаланың жастар бағдарламаларын ресми сайттан қара.')
  if (o.category === 'park') return T('Погуляй и посмотри, кто здесь работает: садовники, аниматоры, спасатели, организаторы праздников.', 'Серуендеп, мұнда кім жұмыс істейтінін көр: бағбандар, аниматорлар, құтқарушылар, мереке ұйымдастырушылары.')
  if (o.category === 'sight') return T('Сфотографируй место и узнай его историю: так начинают экскурсоводы и краеведы.', 'Орынды суретке түсіріп, тарихын біл: экскурсоводтар мен өлкетанушылар осылай бастайды.')
  if (o.id.includes('library')) return T('Спроси про клубы, встречи и мероприятия для школьников.', 'Оқушыларға арналған клубтар, кездесулер мен іс-шаралар туралы сұра.')
  if (o.id.includes('theatre')) return T('Сходи на спектакль и спроси, кто работает за сценой.', 'Спектакльге барып, сахна артында кім жұмыс істейтінін сұра.')
  return T('Сходи на экспозицию и посмотри, кто там работает: экскурсоводы, реставраторы, дизайнеры.', 'Экспозицияға барып, онда кім жұмыс істейтінін көр: экскурсоводтар, реставраторлар, дизайнерлер.')
}

function routeFor(st: MentorState, data: Dataset, path: PathId): MentorState {
  const age = ageFromGrade(st.grade ?? 9)
  const stops = buildRoute(data, path, age)
  st = { ...st, path, stops, stage: 'post' }
  st = bot(st, fill(T(
    'Готово. Твой маршрут на 30 дней по направлению «{p}»: места в Семее и три шага. Начни с первого на этой неделе.',
    'Дайын. «{p}» бағыты бойынша 30 күндік маршрутың: Семейдегі орындар және үш қадам. Біріншісін осы аптада баста.',
  ), { p: pathName(data, path) }), { attach: [{ k: 'route', path, stops }] })
  st = bot(st, T(
    'И честные цифры, если думаешь «остаться или уехать». Это средние по региону, а не зарплата новичка.',
    '«Қалу ма, кету ме» деп ойласаң, міне шынайы сандар. Бұл өңір бойынша орташа көрсеткіш, жаңадан бастаған маманның жалақысы емес.',
  ), { attach: [{ k: 'stats' }] })
  return bot(st, T(
    'А теперь тот же вопрос: насколько тебе понятно, что делать дальше, чтобы выбрать профессию? 1 — совсем туман, 5 — всё ясно.',
    'Енді сол сұрақ: мамандық таңдау үшін әрі қарай не істеу керегі қаншалықты түсінікті? 1 — мүлде тұман, 5 — бәрі анық.',
  ), { prompt: true, chips: clearChips('post') })
}

function askWill(st: MentorState): MentorState {
  return bot({ ...st, stage: 'will' }, T('Что из маршрута ты правда сделаешь?', 'Маршруттан нені шынымен орындайсың?'), {
    prompt: true,
    chips: [
      { label: T('Все шаги', 'Барлық қадамды'), act: { t: 'will', v: 'all' } },
      { label: T('Хотя бы один', 'Кем дегенде біреуін'), act: { t: 'will', v: 'one' } },
      { label: T('Пока ничего', 'Әзірге ештеңе'), act: { t: 'will', v: 'none' } },
    ],
  })
}

function qaIntro(st: MentorState): MentorState {
  return bot({ ...st, stage: 'qa' }, T(
    'Спрашивай! Я знаю профессии, места Семея на карте, пять направлений, ЕНТ, бесплатные курсы и официальные цифры по зарплатам. Если чего-то не знаю, скажу честно.',
    'Сұра! Мен мамандықтарды, Семейдің картадағы орындарын, бес бағытты, ҰБТ-ны, тегін курстарды және жалақы бойынша ресми сандарды білемін. Бірдеңені білмесем, шынын айтамын.',
  ), { chips: qaChips(st, 4) })
}

/** Повторить последний вопрос, на который ждём ответа */
function reprompt(st: MentorState): MentorState {
  const last = [...st.msgs].reverse().find((m) => m.from === 'bot' && m.prompt)
  if (!last) return st
  return bot(st, last.text, { prompt: true, chips: last.chips, attach: last.attach?.filter((a) => a.k === 'path') })
}

// ---------- ответы на вопросы ----------
export interface Answer { known: boolean; text: Text; attach?: Attach[]; chips?: Chip[] }

const orgList = (data: Dataset, pred: (o: Organization) => boolean, max = 6) =>
  data.organizations.filter(pred).sort((a, b) => statusRank(a) - statusRank(b)).slice(0, max).map((o) => o.id)

/** Профессии, названные в тексте (до двух) */
export function findProfessions(text: string): Profession[] {
  return PROFESSIONS.filter((p) => has(text, p.keys)).slice(0, 2)
}

function professionAnswer(p: Profession, data: Dataset, st: MentorState): Answer {
  const age = ageFromGrade(st.grade ?? 10)
  const learn = orgList(data, (o) => o.paths.includes(p.path) && (o.category === 'college' || o.category === 'university') && fitsAge(o, age), 4)
  const ids = learn.length ? learn : orgList(data, (o) => o.paths.includes(p.path) && fitsAge(o, age), 4)
  return {
    known: true,
    text: fill(T(
      '{name}. Чем занимается: {what} Что пригодится: {skills}. Направление — «{path}». Ниже места этого направления в Семее из данных сайта; точный список специальностей уточняй в приёмной комиссии.',
      '{name}. Немен айналысады: {what} Не керек: {skills}. Бағыты — «{path}». Төменде сайт деректеріндегі Семейдің осы бағыттағы орындары; мамандықтардың нақты тізімін қабылдау комиссиясынан нақтыла.',
    ), { name: p.name, what: p.what, skills: p.skills, path: pathName(data, p.path) }),
    attach: [{ k: 'orgs', ids }, { k: 'links', items: [LINKS.hh(p.hh)] }],
    chips: [
      { label: fill(T('Маршрут: «{p}»', 'Маршрут: «{p}»'), { p: pathName(data, p.path) }), act: { t: 'pick', path: p.path } },
      askChip(fill(T('Сколько получает {n}?', '{n} қанша алады?'), { n: { ru: p.name.ru.toLowerCase(), kk: p.name.kk.toLowerCase() } })),
    ],
  }
}

export function answer(text: string, data: Dataset, st: MentorState): Answer {
  const statsText = () => {
    const wA = statOf(data, 'wage', 'abai'), wS = statOf(data, 'wage', 'astana'), wL = statOf(data, 'wage', 'almaty')
    return fill(T(
      'Официальные цифры Бюро национальной статистики: средняя зарплата в области Абай — {a} ₸ ({p}), в Астане — {s} ₸, в Алматы — {l} ₸. Это среднее по всем профессиям и стажу, а не зарплата новичка. Зарплаты по конкретной профессии смотри в вакансиях.',
      'Ұлттық статистика бюросының ресми сандары: Абай облысындағы орташа жалақы — {a} ₸ ({p}), Астанада — {s} ₸, Алматыда — {l} ₸. Бұл барлық мамандықтар мен еңбек өтілі бойынша орташа, жаңадан бастаған маманның жалақысы емес. Нақты мамандықтың жалақысын бос орындардан қара.',
    ), { a: money(wA?.value), s: money(wS?.value), l: money(wL?.value), p: wA?.period ?? T('', '') })
  }
  const cls = classify(text)
  const topPath = ranking(cls.scores)[0]
  const hasPath = cls.scores[topPath] > 0
  const profs = findProfessions(text)
  const prof = profs[0]
  const hhQuery = prof ? prof.hh : hasPath ? data.paths.find((p) => p.id === topPath)?.hhQuery.ru : undefined

  // 1. Безопасность — всегда первым
  if (has(text, [...TOPIC.safety])) {
    return {
      known: true,
      text: T(
        'Мне очень жаль, что тебе сейчас так. Ты не один. Позвони на бесплатную линию доверия для детей и молодёжи 150 — круглосуточно и анонимно. Если опасность прямо сейчас — звони 112. И, пожалуйста, расскажи взрослому, которому доверяешь.',
        'Қазір саған осылай болғанына қатты өкінемін. Сен жалғыз емессің. Балалар мен жастарға арналған тегін сенім телефоны 150-ге хабарлас — тәулік бойы және жасырын. Дәл қазір қауіп болса — 112-ге қоңырау шал. Және өзің сенетін ересек адамға айтып берші.',
      ),
      attach: [{ k: 'links', items: [LINKS.tel150, LINKS.tel112] }],
    }
  }

  // 2. Конкретное место
  const orgs = findOrgs(text)
  if (orgs.length) {
    return {
      known: true,
      text: orgs.length === 1 ? T('Вот это место:', 'Міне, осы орын:') : T('Вот что нашёл:', 'Міне, тапқаным:'),
      attach: [{ k: 'orgs', ids: orgs.slice(0, 4) }],
    }
  }

  // 3. Частые вопросы из базы знаний
  const faq = FAQ.find((f) => has(text, f.keys))
  if (faq) {
    return {
      known: true,
      text: faq.a,
      chips: faq.begin && !st.path ? [beginChip] : undefined,
      attach: faq.id === 'future' ? [{ k: 'links', items: [LINKS.hh(), LINKS.enbek] }] : undefined,
    }
  }

  if (has(text, [...TOPIC.whoami])) {
    return {
      known: true,
      text: fill(T(
        'Я BAGYT — собственный помощник проекта YouthEra Семей. Я не нейросеть и работаю прямо в твоём телефоне, бесплатно: знаю {n} профессий, места Семея с карты, ЕНТ, курсы и официальные цифры. Если чего-то не знаю, так и скажу.',
        'Мен — BAGYT, YouthEra Семей жобасының өз көмекшісімін. Мен нейрожелі емеспін және тегін, тікелей телефоныңда жұмыс істеймін: {n} мамандықты, Семейдің картадағы орындарын, ҰБТ-ны, курстарды және ресми сандарды білемін. Бірдеңені білмесем, соны айтамын.',
      ), { n: PROFESSIONS.length }),
      chips: qaChips(st),
    }
  }
  if (has(text, [...TOPIC.unsure])) {
    return {
      known: true,
      text: T('Не знать — нормально. Давай я задам пять вопросов, и посмотрим, что вырисуется.', 'Білмеу — қалыпты жағдай. Бес сұрақ қояйын, не шығатынын көрейік.'),
      chips: [beginChip],
    }
  }
  if (has(text, [...TOPIC.salary])) {
    return { known: true, text: statsText(), attach: [{ k: 'stats' }, { k: 'links', items: [LINKS.hh(hhQuery)] }] }
  }
  if (has(text, [...TOPIC.move])) {
    return {
      known: true,
      text: T(
        'Оба пути нормальные. В больших городах зарплаты выше, но и расходы другие: жильё, дорога. Это стоит посчитать заранее. Многие сначала учатся или пробуют профессию дома, а потом решают. Вот официальные цифры:',
        'Екі жол да қалыпты. Үлкен қалаларда жалақы жоғары, бірақ шығындар да басқа: тұрғын үй, жол. Мұны алдын ала есептеген жөн. Көбі алдымен үйде оқып немесе мамандықты байқап көріп, содан кейін шешеді. Міне ресми сандар:',
      ),
      attach: [{ k: 'stats' }],
    }
  }
  // 4. Профессия: чем занимается, что пригодится, где в Семее учиться
  if (prof) return professionAnswer(prof, data, st)

  if (has(text, [...TOPIC.admission])) {
    const wantsCollege = has(text, [...TOPIC.college]) || has(text, ['после 9', '9 класс'])
    const ids = orgList(data, (o) => o.category === (wantsCollege ? 'college' : 'university'), wantsCollege ? 8 : 3)
    return {
      known: true,
      text: T(
        'Коротко: после 9 класса можно поступить в колледж, после 11 — в колледж или университет. Для поступления в университет сдают ЕНТ, по его результатам дают и гранты. ЕНТ проводит Национальный центр тестирования, там же есть бесплатный пробный тест. Даты и правила меняются, поэтому сверяйся только с официальным сайтом.',
        'Қысқаша: 9-сыныптан кейін колледжге, 11-сыныптан кейін колледжге немесе университетке түсуге болады. Университетке түсу үшін ҰБТ тапсырады, гранттар да соның нәтижесімен беріледі. ҰБТ-ны Ұлттық тестілеу орталығы өткізеді, сонда тегін сынақ тест те бар. Мерзімдер мен ережелер өзгеріп тұрады, сондықтан тек ресми сайтқа сүйен.',
      ),
      attach: [{ k: 'links', items: [LINKS.ntc, LINKS.probEnt] }, { k: 'orgs', ids }],
    }
  }
  if (has(text, [...TOPIC.jobs])) {
    return {
      known: true,
      text: T(
        'Коротко по закону: трудовой договор — с 16 лет; с 14–15 лет можно работать в свободное от учёбы время, и договор подписывает родитель. До 16 лет — не больше 24 часов в неделю, в 16–17 — не больше 36. До 18 нельзя ночью, сверхурочно и на опасных работах. Во вкладке «Работа» — вакансии, шаблон отклика и как добраться до работодателя.',
        'Заң бойынша қысқаша: еңбек шарты — 16 жастан; 14–15 жаста оқудан бос уақытта жұмыс істеуге болады, шартқа ата-анаң қол қояды. 16 жасқа дейін — аптасына 24 сағаттан көп емес, 16–17 жаста — 36 сағаттан көп емес. 18 жасқа дейін түнде, үстеме және қауіпті жұмыс істеуге болмайды. «Жұмыс» бөлімінде — бос орындар, өтінім үлгісі және жұмыс берушіге қалай жетуге болатыны.',
      ),
      attach: [{ k: 'links', items: [LINKS.enbekTeen, LINKS.qyzmet, LINKS.hhNoExp, ...(hhQuery ? [LINKS.hh(hhQuery)] : [])] }],
      chips: [{ label: T('Открыть вкладку «Работа»', '«Жұмыс» бөлімін ашу'), act: { t: 'nav', to: '/jobs' } }],
    }
  }
  if (has(text, [...TOPIC.courses])) {
    return {
      known: true,
      text: T(
        'Бесплатно и онлайн можно начать с Skills Enbek — курсы по рабочим профессиям от Министерства труда, и с BilimLand — уроки и материалы для школьников.',
        'Тегін және онлайн Skills Enbek-тен бастауға болады — Еңбек министрлігінің жұмысшы мамандықтары бойынша курстары, және BilimLand — оқушыларға арналған сабақтар мен материалдар.',
      ),
      attach: [{ k: 'links', items: [LINKS.skills, LINKS.bilim] }],
    }
  }
  if (has(text, [...TOPIC.parents])) {
    return {
      known: true,
      text: T(
        'Попробуй так. Первое: сам попробуй дело — курс, кружок, день открытых дверей. Второе: покажи родителям план — что, где и сколько времени. Третье: спроси, чего они опасаются, и ответь фактами. Постер маршрута удобно показать им.',
        'Былай байқап көр. Біріншіден: ісіңді өзің байқап көр — курс, үйірме, ашық есік күні. Екіншіден: ата-анаңа жоспарыңды көрсет — не, қайда және қанша уақыт. Үшіншіден: неден алаңдайтынын сұрап, фактілермен жауап бер. Маршрут постерін көрсету ыңғайлы.',
      ),
      chips: st.path ? undefined : [beginChip],
    }
  }
  const listIntro = T('Вот что есть на карте сайта:', 'Сайт картасында мыналар бар:')
  if (has(text, [...TOPIC.parks])) {
    return {
      known: true,
      text: T('Куда сходить погулять в Семее — парки и места у Иртыша с карты сайта. В разделе «Город» есть готовая прогулка по центру и кнопки «Как добраться».',
        'Семейде қайда серуендеуге болады — сайт картасындағы саябақтар мен Ертіс жағасындағы орындар. «Қала» бөлімінде орталық бойынша дайын серуен және «Қалай жетуге болады» батырмалары бар.'),
      attach: [{ k: 'orgs', ids: orgList(data, (o) => o.category === 'park') }],
      chips: [{ label: T('Открыть «Город»', '«Қала» бөлімін ашу'), act: { t: 'nav', to: '/city' } }],
    }
  }
  if (has(text, [...TOPIC.sights])) {
    return {
      known: true,
      text: T('Главные достопримечательности Семея на карте сайта. Факты взяты из Википедии и OpenStreetMap, ссылки — в карточке места.',
        'Семейдің басты көрікті жерлері сайт картасында. Деректер Уикипедия мен OpenStreetMap-тан алынған, сілтемелер — орын карточкасында.'),
      attach: [{ k: 'orgs', ids: orgList(data, (o) => o.category === 'sight' || o.id.includes('museum'), 6) }],
      chips: [{ label: T('Прогулка по центру', 'Орталық бойынша серуен'), act: { t: 'nav', to: '/city' } }],
    }
  }
  if (has(text, [...TOPIC.museum])) return { known: true, text: listIntro, attach: [{ k: 'orgs', ids: orgList(data, (o) => o.id.includes('museum')) }] }
  if (has(text, [...TOPIC.library])) return { known: true, text: listIntro, attach: [{ k: 'orgs', ids: orgList(data, (o) => o.id.includes('library')) }] }
  if (has(text, [...TOPIC.club])) return { known: true, text: listIntro, attach: [{ k: 'orgs', ids: orgList(data, (o) => o.category === 'youth') }] }

  // Направление по ключевым словам: «где учиться на повара», «хочу работать с детьми»
  if (hasPath) {
    const age = ageFromGrade(st.grade ?? 10)
    const ids = orgList(data, (o) => o.paths.includes(topPath) && fitsAge(o, age), 4)
    return {
      known: true,
      text: fill(T('Это направление «{p}». Вот где в Семее с ним связаны места:', 'Бұл — «{p}» бағыты. Семейде осыған байланысты орындар:'), { p: pathName(data, topPath) }),
      attach: [{ k: 'path', path: topPath }, { k: 'orgs', ids }],
      chips: [{ label: T('Построить маршрут', 'Маршрут құру'), act: { t: 'pick', path: topPath } }],
    }
  }
  if (has(text, [...TOPIC.college])) return { known: true, text: listIntro, attach: [{ k: 'orgs', ids: orgList(data, (o) => o.category === 'college', 8) }] }
  if (has(text, [...TOPIC.university])) return { known: true, text: listIntro, attach: [{ k: 'orgs', ids: orgList(data, (o) => o.category === 'university') }] }

  if (has(text, [...TOPIC.greet])) {
    return { known: true, text: T('Сәлем! Спрашивай или давай поговорим о том, кем ты хочешь стать.', 'Сәлем! Сұра немесе кім болғың келетіні туралы сөйлесейік.'), chips: qaChips(st) }
  }
  if (has(text, [...TOPIC.thanks])) {
    return { known: true, text: T('Пожалуйста! Если появятся вопросы, я здесь.', 'Оқасы жоқ! Сұрақ туындаса, мен осындамын.') }
  }
  if (has(text, [...TOPIC.help])) {
    return {
      known: true,
      text: T('Могу так: поговорить и построить маршрут, найти место в Семее (напиши название), рассказать про направления, зарплаты, ЕНТ и бесплатные курсы, подсказать работу для подростков и куда сходить в городе.',
        'Былай көмектесе аламын: сөйлесіп, маршрут құру, Семейдегі орынды табу (атауын жаз), бағыттар, жалақы, ҰБТ және тегін курстар туралы айту, жасөспірімдерге жұмыс және қалада қайда бару керегін айту.'),
      chips: [beginChip, { label: T('Работа для подростков', 'Жасөспірімдерге жұмыс'), act: { t: 'nav', to: '/jobs' } }, { label: T('Город: парки и прогулки', 'Қала: саябақтар мен серуен'), act: { t: 'nav', to: '/city' } }, { label: T('Открыть карту', 'Картаны ашу'), act: { t: 'nav', to: '/map' } }, { label: T('Все направления', 'Барлық бағыттар'), act: { t: 'nav', to: '/paths' } }],
    }
  }

  return {
    known: false,
    text: T(
      'Я помогаю с одним: выбрать профессию и найти, где её попробовать в Семее — учёба, работа для подростков, места города. На этот вопрос проверенного ответа у меня нет. Спроси иначе или выбери тему:',
      'Мен бір нәрсеге көмектесемін: мамандық таңдап, оны Семейде қай жерде байқап көруге болатынын табу — оқу, жасөспірімдерге жұмыс, қаладағы орындар. Бұл сұраққа тексерілген жауабым жоқ. Басқаша сұра немесе тақырып таңда:',
    ),
    chips: qaChips(st, 4),
  }
}

const sayAnswer = (st: MentorState, a: Answer) => bot(st, a.text, { attach: a.attach, chips: a.chips })

// ---------- главный шаг ----------
export type Input = { act: Act; label: Text } | { text: string }
export interface StepResult { st: MentorState }

export function initialState(): MentorState {
  const st: MentorState = {
    v: 2, stage: 'intro', qi: 0, grade: null, hours: 5, preClear: null, postClear: null, will: null,
    scores: zero(), words: [], path: null, stops: [], msgs: [], nextId: 1,
  }
  return intro(st)
}

function nextQuestion(st: MentorState, data: Dataset): MentorState {
  return st.qi + 1 < INTERVIEW.length ? askQ(st, st.qi + 1) : summarize(st, data)
}

function applyAct(st: MentorState, act: Act, data: Dataset): StepResult {
  switch (act.t) {
    case 'begin':
      return { st: st.grade ? askPre({ ...st, scores: zero(), words: [] }) : askGrade(st) }
    case 'qa':
      return { st: qaIntro(st) }
    case 'grade': {
      st = { ...st, grade: act.v }
      return { st: askPre(st) }
    }
    case 'clear': {
      if (act.phase === 'pre') {
        st = { ...st, preClear: act.v || null }
        const re = act.v && act.v <= 2
          ? T('Нормально, для этого я и здесь.', 'Қалыпты жағдай, мен сол үшін осындамын.')
          : act.v >= 4 ? T('Отлично, тогда проверим твою идею.', 'Тамаша, онда ойыңды тексеріп көрейік.') : T('Понял, поехали.', 'Түсіндім, кеттік.')
        return { st: askQ(bot(st, re), 0) }
      }
      st = { ...st, postClear: act.v || null }
      return { st: askWill(st) }
    }
    case 'ans': {
      const q = INTERVIEW[st.qi]
      if (st.stage !== 'interview' || !q || q.id !== act.q) return { st }
      const o = q.opts[act.i]
      if (!o) return { st }
      const scores = { ...st.scores }
      for (const k of Object.keys(o.w) as PathId[]) scores[k] += o.w[k] ?? 0
      st = { ...st, scores, hours: o.hours ?? st.hours }
      return { st: nextQuestion(bot(st, o.re), data) }
    }
    case 'pick':
      return { st: routeFor(st, data, act.path) }
    case 'paths':
      return { st: bot({ ...st, stage: 'summary' }, T('Вот все пять направлений. Выбери любое, маршрут построю под него.', 'Міне бес бағыттың бәрі. Кез келгенін таңда, маршрутты соған құрамын.'), { prompt: true, chips: pathChips(data) }) }
    case 'will': {
      st = { ...st, will: act.v, stage: 'qa' }
      st = bot(st, T(
        'Спасибо! Твои оценки «до» и «после» помогут команде понять, работает ли BAGYT. Отправляем их анонимно: только класс, направление и оценки, без имени.',
        'Рақмет! «Дейін» және «кейін» бағаларың команданың BAGYT жұмыс істей ме, соны түсінуіне көмектеседі. Оларды жасырын жібереміз: тек сынып, бағыт және бағалар, атыңсыз.',
      ), { pilot: true })
      return { st: qaIntro(st) }
    }
    case 'ask':
      return handleText(st, `${act.text.ru} ${act.text.kk}`, data)
    case 'restart':
      return { st: initialState() }
    case 'nav':
      return { st }
  }
}

function handleText(st: MentorState, text: string, data: Dataset): StepResult {
  const answerOrReprompt = (s: MentorState): MentorState => {
    const a = answer(text, data, s)
    if (a.known) return reprompt(sayAnswer(s, a))
    return reprompt(bot(s, T('Не до конца понял. Выбери вариант ниже или напиши по-другому.', 'Толық түсінбедім. Төмендегі нұсқаны таңда немесе басқаша жаз.')))
  }

  switch (st.stage) {
    case 'intro':
      if (has(text, AGREE)) return { st: askGrade(st) }
      st = { ...st, stage: 'qa' }
      break
    case 'grade': {
      const n = parseNumber(text, 5, 11)
      return { st: n ? askPre({ ...st, grade: n }) : answerOrReprompt(st) }
    }
    case 'pre':
    case 'post': {
      const n = parseNumber(text, 1, 5)
      if (n) return applyAct(st, { t: 'clear', v: n, phase: st.stage }, data)
      return { st: answerOrReprompt(st) }
    }
    case 'will': {
      const v: Will | null = has(text, ['все', 'всё', 'бари', 'барлык']) ? 'all'
        : has(text, ['один', 'одну', 'биреу', 'бир кадам']) ? 'one'
          : has(text, ['ничего', '=нет', 'жок', 'ештене']) ? 'none' : null
      if (v) return applyAct(st, { t: 'will', v }, data)
      return { st: answerOrReprompt(st) }
    }
    case 'interview': {
      const q = INTERVIEW[st.qi]
      if (q.id === 'hours') {
        const n = parseNumber(text, 0, 60)
        if (n != null) {
          const i = n <= 2 ? 0 : n <= 5 ? 1 : 2
          return applyAct(st, { t: 'ans', q: q.id, i }, data)
        }
        return { st: answerOrReprompt(st) }
      }
      const c = classify(text)
      const total = Object.values(c.scores).reduce((a, b) => a + b, 0)
      if (total > 0 && !looksLikeQuestion(text)) {
        const scores = { ...st.scores }
        for (const k of Object.keys(c.scores) as PathId[]) scores[k] += Math.min(c.scores[k], 2) * 2
        const top = ranking(c.scores)[0]
        const words = [...st.words, ...c.words.filter((w) => !st.words.includes(w))].slice(0, 6)
        st = bot({ ...st, scores, words }, fill(T('Слышу: {w}. Это ближе к направлению «{p}».', 'Естідім: {w}. Бұл «{p}» бағытына жақынырақ.'), {
          w: c.words.slice(0, 2).map((w) => `«${w}»`).join(', '), p: pathName(data, top),
        }))
        return { st: nextQuestion(st, data) }
      }
      return { st: answerOrReprompt(st) }
    }
    case 'summary': {
      if (has(text, AGREE)) return applyAct(st, { t: 'pick', path: ranking(st.scores)[0] }, data)
      return { st: answerOrReprompt(st) }
    }
    case 'qa':
      break
  }

  // Режим вопросов
  return { st: sayAnswer(st, answer(text, data, st)) }
}

export function step(prev: MentorState, input: Input, data: Dataset): StepResult {
  if ('act' in input) {
    if (input.act.t === 'restart') return { st: initialState() }
    const st = push(prev, 'me', input.label)
    return applyAct(st, input.act, data)
  }
  const text = input.text.trim().slice(0, 500)
  if (!text) return { st: prev }
  const st = push(prev, 'me', T(text, text))
  return handleText(st, text, data)
}

/** Кусок данных для ответа пилоту: можно ли отправлять и что именно */
export function pilotPayload(st: MentorState, lang: 'ru' | 'kk') {
  if (!st.path || !st.will || !st.grade || st.grade < 8 || st.grade > 11) return null
  return {
    city: 'semey', grade: st.grade, path_id: st.path, lang,
    pre_count: null, pre_clear: st.preClear, post_count: null, post_clear: st.postClear, will_do: st.will,
  }
}
