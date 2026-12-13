import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fmtDate, useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import type { JobKind, Text, Vacancy } from '../lib/types'
import { Directions } from '../components/Directions'
import { ExtIcon } from '../components/Icons'

const T = (ru: string, kk: string): Text => ({ ru, kk })

interface Kind {
  id: Exclude<JobKind, 'other'>
  title: Text
  age: number
  what: Text
  /** запрос для поиска на hh.kz (только Семей) */
  hh?: string
  extra: Text
}

// Виды подработки. Возраст — по найденным объявлениям, а не обещание: условия всегда уточняются у работодателя.
const KINDS: Kind[] = [
  { id: 'promo', title: T('Промоутер, анкетёр', 'Промоутер, сауалнамашы'), age: 14, hh: 'промоутер',
    what: T('Опросы и рассказ о товаре в торговых центрах и на мероприятиях. Встречаются объявления «от 14 лет».', 'Сауда орталықтары мен іс-шараларда сауалнама жүргізу және тауар туралы айту. «14 жастан» хабарландырулар кездеседі.'),
    extra: T('Хороший промоутер пунктуален и спокойно общается с незнакомыми людьми. Не соглашайся раздавать что-то ночью или без договора.', 'Жақсы промоутер уақытында келеді және бейтаныс адамдармен сабырлы сөйлеседі. Түнде немесе шартсыз бірдеңе таратуға келіспе.') },
  { id: 'food', title: T('Помощник на кухне, кондитера, пекаря', 'Ас үйде, кондитерге, наубайшыға көмекші'), age: 14, hh: 'помощник повара',
    what: T('Подготовка продуктов, упаковка, помощь мастеру. На Enbek.kz есть вакансии с пометкой «Работа от 14 лет».', 'Азық дайындау, қаптау, шеберге көмек. Enbek.kz сайтында «14 жастан жұмыс» белгісі бар бос орындар бар.'),
    extra: T('Для работы с едой работодатели обычно просят медицинскую книжку — спроси заранее, кто её оформляет и оплачивает.', 'Тағаммен жұмыс істеу үшін жұмыс берушілер әдетте медициналық кітапша сұрайды — оны кім рәсімдеп, кім төлейтінін алдын ала сұра.') },
  { id: 'kids', title: T('Аниматор, фотограф в детском центре', 'Балалар орталығында аниматор, фотограф'), age: 16, hh: 'аниматор',
    what: T('Праздники, игры, фото и аквагрим для детей. В Семее нашли объявление «от 16 лет, обучаем с нуля».', 'Балаларға мереке, ойын, фото және аквагрим. Семейден «16 жастан, нөлден үйретеміз» хабарландыруын таптық.'),
    extra: T('Нужны терпение и любовь к детям. Вечерние смены заканчиваются не позже 22:00 — ночью до 18 лет работать нельзя.', 'Шыдамдылық пен балаларды жақсы көру керек. Кешкі ауысымдар 22:00-ден кешіктірмей бітеді — 18 жасқа дейін түнде жұмыс істеуге болмайды.') },
  { id: 'volunteer', title: T('Волонтёр (без оплаты)', 'Ерікті (ақысыз)'), age: 14,
    what: T('Помощь на городских событиях, в библиотеках, Дворце молодёжи. Денег не платят, зато это опыт, знакомства и строчка в резюме.', 'Қалалық іс-шараларда, кітапханаларда, Жастар сарайында көмек. Ақша төленбейді, бірақ бұл тәжірибе, таныстар және түйіндемедегі жол.'),
    extra: T('Волонтёрство — самый безопасный первый шаг: договор не нужен, но родителям всё равно скажи, где ты и до какого времени.', 'Еріктілік — ең қауіпсіз алғашқы қадам: шарт керек емес, бірақ ата-анаңа қайда және қашанға дейін екеніңді бәрібір айт.') },
]

const LAW = [
  { t: T('С 16 лет', '16 жастан'), d: T('Можно заключить трудовой договор самому.', 'Еңбек шартын өзің жасай аласың.') },
  { t: T('С 14–15 лет', '14–15 жаста'), d: T('Только в свободное от учёбы время, без вреда здоровью и учёбе. Договор подписывает один из родителей.', 'Тек оқудан бос уақытта, денсаулық пен оқуға зиянсыз. Шартқа ата-ананың бірі қол қояды.') },
  { t: T('Часы', 'Сағаттар'), d: T('До 16 лет — не больше 24 часов в неделю, в 16–17 — не больше 36.', '16 жасқа дейін — аптасына 24 сағаттан көп емес, 16–17 жаста — 36 сағаттан көп емес.') },
  { t: T('До 18 нельзя', '18 жасқа дейін болмайды'), d: T('Ночью, сверхурочно, по совместительству и на опасных работах.', 'Түнде, үстеме, қоса атқару және қауіпті жұмыстарда.') },
]

const SEARCH = [
  { label: T('Enbek.kz — «для школьников», область Абай', 'Enbek.kz — «оқушыларға», Абай облысы'), url: 'https://www.enbek.kz/ru/search/vacancy?tag=school&region_id=10' },
  { label: T('Qyzmet — Семей, без опыта, для студентов', 'Qyzmet — Семей, тәжірибесіз, студенттерге'), url: 'https://qyzmet.kz/vacansii?l=%D0%A1%D0%B5%D0%BC%D0%B5%D0%B9&jt=for_students,no_experience,with_training' },
  { label: T('hh.kz — Семей, без опыта', 'hh.kz — Семей, тәжірибесіз'), url: 'https://hh.kz/search/vacancy?area=185&experience=noExperience' },
  { label: T('Kaspi Работа (выбери город Семей)', 'Kaspi Жұмыс (Семей қаласын таңда)'), url: 'https://jumys.kaspi.kz/' },
  { label: T('Telegram-канал «Работа Семей» (объявления не проверяются)', '«Работа Семей» Telegram-арнасы (хабарландырулар тексерілмейді)'), url: 'https://t.me/rabota_semey_official' },
]

function template(kindTitle: string, lang: 'ru' | 'kk', vacancy?: string) {
  return lang === 'kk'
    ? `Сәлеметсіз бе! Менің атым ___, ___ жастамын, ___-сыныпта оқимын. «${vacancy ?? kindTitle}» бос орнын көрдім. Сабақтан бос уақытта ___ жұмыс істей аламын. Тәжірибем әзірге жоқ, бірақ тез үйренемін. Әңгімелесуге ата-анаммен бірге келуге бола ма және нақты мекенжай қандай?`
    : `Здравствуйте! Меня зовут ___, мне ___ лет, учусь в ___ классе. Увидел(а) вашу вакансию «${vacancy ?? kindTitle}». Могу работать в свободное от учёбы время: ___. Опыта пока нет, но быстро учусь. Можно прийти на собеседование вместе с родителем и какой точный адрес?`
}

export default function Jobs() {
  const { L, lang } = useLang()
  const { data } = useData()
  const [params, setParams] = useSearchParams()
  const guideRef = useRef<HTMLElement>(null)
  const kindId = (params.get('kind') as Kind['id'] | null) ?? null
  const vacancy = data.vacancies.find((v) => v.id === params.get('v'))
  const kind = KINDS.find((k) => k.id === kindId) ?? null
  const [address, setAddress] = useState('')
  const [copied, setCopied] = useState(false)

  const choose = (id: Kind['id'], v?: Vacancy) => {
    const next = new URLSearchParams()
    next.set('kind', id)
    if (v) next.set('v', v.id)
    setParams(next, { replace: true })
    setCopied(false)
    setAddress(v?.address ? L(v.address) : '')
    requestAnimationFrame(() => guideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const vacancies = useMemo(() => [...data.vacancies].sort((a, b) => Number(b.inSemey) - Number(a.inSemey) || a.minAge - b.minAge), [data.vacancies])
  const text = kind ? template(L(kind.title), lang, vacancy ? L(vacancy.title).split(' — ')[0] : undefined) : ''

  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true) } catch { setCopied(false) }
  }

  return (
    <div className="wrap page-pad jobs">
      <p className="kicker">{L({ ru: 'Работа для подростков', kk: 'Жасөспірімдерге жұмыс' })}</p>
      <h1 className="h2">{L({ ru: 'Подработка в Семее: честно и по закону', kk: 'Семейдегі қосымша жұмыс: адал және заң бойынша' })}</h1>
      <p className="sub">{L({
        ru: 'Выбери, чем хочешь заняться, — получишь пошаговую инструкцию: где искать, что взять с собой, как откликнуться и как добраться до работодателя.',
        kk: 'Немен айналысқың келетінін таңда — қадамдық нұсқаулық аласың: қайдан іздеу, өзіңмен не алу, қалай өтінім беру және жұмыс берушіге қалай жету.',
      })}</p>

      <section className="section">
        <h2 className="h3">{L({ ru: 'Что разрешает закон', kk: 'Заң неге рұқсат етеді' })}</h2>
        <div className="law">
          {LAW.map((x) => (
            <div key={x.t.ru} className="law-item"><strong>{L(x.t)}</strong><span>{L(x.d)}</span></div>
          ))}
        </div>
        <p className="note">
          {L({ ru: 'По Трудовому кодексу РК (ст. 31 и др.) в пересказе: ', kk: 'ҚР Еңбек кодексі (31-бап және т.б.) бойынша, қысқаша: ' })}
          <a href="https://adilet.zan.kz/rus/docs/K1500000414" target="_blank" rel="noopener noreferrer">adilet.zan.kz</a>,{' '}
          <a href="https://wageindicator.org/ru-kz/ai/rabota-v-kazakhstane/trudovoe-pravo/spravedlivoe-obraschenie/nesovershennoletnie-i-molodezh/" target="_blank" rel="noopener noreferrer">WageIndicator</a>,{' '}
          <a href="https://www.nur.kz/nurfin/economy/1869716-na-kakih-usloviah-razreseno-rabotat-nesoversennoletnim-v-kazahstane/" target="_blank" rel="noopener noreferrer">nur.kz</a>.
          {L({ ru: ' Это не юридическая консультация: спорные вопросы задай родителям или в центре занятости.', kk: ' Бұл заң кеңесі емес: даулы сұрақтарды ата-анаңа немесе халықты жұмыспен қамту орталығына қой.' })}
        </p>
      </section>

      <section className="section">
        <h2 className="h3">{L({ ru: '1. Выбери, чем заняться', kk: '1. Немен айналысатыныңды таңда' })}</h2>
        <div className="kinds" role="radiogroup" aria-label={L({ ru: 'Вид подработки', kk: 'Қосымша жұмыс түрі' })}>
          {KINDS.map((k) => (
            <button key={k.id} type="button" role="radio" aria-checked={kind?.id === k.id} className="kind" onClick={() => choose(k.id)}>
              <strong>{L(k.title)}</strong>
              <span className="kind-age">{L({ ru: `обычно с ${k.age} лет`, kk: `әдетте ${k.age} жастан` })}</span>
              <span>{L(k.what)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section guide-wrap" ref={guideRef} aria-live="polite">
        {kind ? (
          <>
            <h2 className="h3">{L({ ru: '2. Инструкция: ', kk: '2. Нұсқаулық: ' })}{vacancy ? L(vacancy.title) : L(kind.title)}</h2>
            <ol className="guide">
              <li>
                <strong>{L({ ru: 'Проверь возраст и время', kk: 'Жасың мен уақытыңды тексер' })}</strong>
                <span>{L({
                  ru: `Обычно берут с ${vacancy?.minAge ?? kind.age} лет. Если тебе 14–15 — договор подписывает родитель, и работать можно не больше 24 часов в неделю. В 16–17 — до 36 часов. Ночью нельзя.`,
                  kk: `Әдетте ${vacancy?.minAge ?? kind.age} жастан алады. 14–15 жаста болсаң — шартқа ата-анаң қол қояды және аптасына 24 сағаттан көп жұмыс істеуге болмайды. 16–17 жаста — 36 сағатқа дейін. Түнде болмайды.`,
                })}</span>
              </li>
              <li>
                <strong>{L({ ru: 'Поговори с родителями и собери документы', kk: 'Ата-анаңмен сөйлесіп, құжаттарды жина' })}</strong>
                <span>{L({
                  ru: 'Удостоверение личности (или свидетельство о рождении, если удостоверения ещё нет). Если тебе нет 16 — письменное согласие и подпись родителя. ',
                  kk: 'Жеке куәлік (немесе куәлік әлі болмаса, туу туралы куәлік). 16-ға толмасаң — ата-ананың жазбаша келісімі мен қолы. ',
                })}{L(kind.extra)}</span>
              </li>
              <li>
                <strong>{L({ ru: 'Найди вакансию', kk: 'Бос орын тап' })}</strong>
                {vacancy ? (
                  <span>
                    <a href={vacancy.url} target="_blank" rel="noopener noreferrer">{L({ ru: 'Открыть объявление', kk: 'Хабарландыруды ашу' })} ({vacancy.sourceLabel}) <ExtIcon /></a>
                    {' — '}{L(vacancy.note)}
                  </span>
                ) : kind.id === 'volunteer' ? (
                  <span>{L({ ru: 'Спроси о волонтёрстве в школе, в ', kk: 'Еріктілік туралы мектепте, ' })}<Link to="/organizations/palace-of-youth">{L({ ru: 'Дворце молодёжи', kk: 'Жастар сарайында' })}</Link>{L({ ru: ' и в ', kk: ' және ' })}<Link to="/organizations/abai-regional-library">{L({ ru: 'библиотеке Абая', kk: 'Абай кітапханасында' })}</Link>{L({ ru: '.', kk: ' сұра.' })}</span>
                ) : (
                  <span className="links-inline">
                    {kind.hh && <a href={`https://hh.kz/search/vacancy?area=185&text=${encodeURIComponent(kind.hh)}`} target="_blank" rel="noopener noreferrer">hh.kz: «{kind.hh}» {L({ ru: 'в Семее', kk: 'Семейде' })} <ExtIcon /></a>}
                    {SEARCH.slice(0, 2).map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{L(s.label)} <ExtIcon /></a>)}
                  </span>
                )}
              </li>
              <li>
                <strong>{L({ ru: 'Откликнись', kk: 'Өтінім жібер' })}</strong>
                <span>{L({ ru: 'Напиши или позвони по контакту из объявления. Можно взять этот текст и заполнить пропуски:', kk: 'Хабарландырудағы байланыс бойынша жаз немесе қоңырау шал. Осы мәтінді алып, бос орындарды толтыруға болады:' })}</span>
                <textarea className="tpl" readOnly value={text} rows={5} aria-label={L({ ru: 'Шаблон отклика', kk: 'Өтінім үлгісі' })} />
                <button type="button" className="btn small ghost" onClick={copy}>{copied ? L({ ru: 'Скопировано', kk: 'Көшірілді' }) : L({ ru: 'Скопировать текст', kk: 'Мәтінді көшіру' })}</button>
              </li>
              <li>
                <strong>{L({ ru: 'Доберись до работодателя', kk: 'Жұмыс берушіге жет' })}</strong>
                <span>{vacancy && !vacancy.address
                  ? L({ ru: `В объявлении: ${vacancy.area.ru} `, kk: `Хабарландыруда: ${vacancy.area.kk} ` })
                  : ''}{L({ ru: 'Узнай точный адрес у работодателя, впиши его сюда — и открой маршрут в картах.', kk: 'Нақты мекенжайды жұмыс берушіден біліп, осында жаз — және маршрутты картада аш.' })}</span>
                {vacancy?.lat != null && vacancy.lng != null ? (
                  <Directions points={[{ lat: vacancy.lat, lng: vacancy.lng }]} />
                ) : (
                  <>
                    <label className="sr-only" htmlFor="job-address">{L({ ru: 'Адрес работодателя', kk: 'Жұмыс берушінің мекенжайы' })}</label>
                    <input id="job-address" className="search" placeholder={L({ ru: 'Например: ул. Абая, 100', kk: 'Мысалы: Абай к-сі, 100' })} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={120} />
                    {address.trim().length > 3 && <Directions address={address.trim()} />}
                  </>
                )}
              </li>
              <li>
                <strong>{L({ ru: 'Собеседование: безопасно', kk: 'Әңгімелесу: қауіпсіз' })}</strong>
                <span>{L({
                  ru: 'Иди днём и лучше со взрослым; скажи родителям адрес и время. Тревожные признаки: просят заплатить за обучение или форму, просят фото документов до встречи, зовут на квартиру или поздно вечером, обещают большие деньги «без усилий». В таком случае уходи и расскажи взрослым.',
                  kk: 'Күндіз және ересекпен бірге бар; ата-анаңа мекенжай мен уақытты айт. Қауіпті белгілер: оқу немесе киім үшін ақша сұрайды, кездесуге дейін құжат фотосын сұрайды, пәтерге немесе кеш шақырады, «күш салмай» көп ақша уәде етеді. Мұндайда кет те, ересектерге айт.',
                })}</span>
              </li>
            </ol>
          </>
        ) : (
          <p className="note">{L({ ru: 'Выбери вид подработки выше — здесь появится пошаговая инструкция.', kk: 'Жоғарыдан қосымша жұмыс түрін таңда — мұнда қадамдық нұсқаулық шығады.' })}</p>
        )}
      </section>

      <section className="section">
        <h2 className="h3">{L({ ru: 'Вакансии, которые мы проверили', kk: 'Біз тексерген бос орындар' })}</h2>
        <p className="note">{L({ ru: 'Вакансии быстро закрываются. У каждой — дата проверки и честная пометка: в Семее она или это пример из другого города.', kk: 'Бос орындар тез жабылады. Әрқайсысында — тексерілген күні және адал белгі: Семейде ме, әлде басқа қаладан үлгі ме.' })}</p>
        <div className="grid">
          {vacancies.map((v) => (
            <article key={v.id} className="card vac">
              <div className="row" style={{ gap: 6 }}>
                <span className={'tag ' + (v.inSemey ? 'cyan' : 'amber')}>{L(v.city)}</span>
                <span className="tag">{L({ ru: `с ${v.minAge} лет`, kk: `${v.minAge} жастан` })}</span>
              </div>
              <h3 className="h3" style={{ marginTop: 8 }}>{L(v.title)}</h3>
              <dl className="kv">
                <dt>{L({ ru: 'График', kk: 'Кесте' })}</dt><dd>{L(v.schedule)}</dd>
                <dt>{L({ ru: 'Оплата', kk: 'Төлем' })}</dt><dd>{L(v.pay)}</dd>
                {v.postedAt && <><dt>{L({ ru: 'Опубликовано', kk: 'Жарияланды' })}</dt><dd>{fmtDate(v.postedAt)}</dd></>}
                <dt>{L({ ru: 'Проверено', kk: 'Тексерілді' })}</dt><dd>{fmtDate(v.checkedAt)}</dd>
              </dl>
              <p className="dtext">{L(v.note)}</p>
              <div className="row" style={{ marginTop: 12 }}>
                {v.kind !== 'other' && <button type="button" className="btn small" onClick={() => choose(v.kind as Kind['id'], v)}>{L({ ru: 'Выбрать и получить инструкцию', kk: 'Таңдап, нұсқаулық алу' })}</button>}
                <a className="btn small ghost" href={v.url} target="_blank" rel="noopener noreferrer">{v.sourceLabel} <ExtIcon /></a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="h3">{L({ ru: 'Свежие вакансии каждый день', kk: 'Күн сайынғы жаңа бос орындар' })}</h2>
        <ul className="att links-card">
          {SEARCH.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{L(s.label)} ↗</a></li>)}
        </ul>
      </section>
    </div>
  )
}
