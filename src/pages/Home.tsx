import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { canAnimate } from '../lib/device'
import { ChevIcon } from '../components/Icons'

const ASK = [
  { ru: 'Где в Семее учиться на повара?', kk: 'Семейде аспаздыққа қайда оқуға болады?' },
  { ru: 'Сколько платят в области Абай?', kk: 'Абай облысында қанша жалақы төлейді?' },
  { ru: 'Что такое ЕНТ и как поступить?', kk: 'ҰБТ деген не және қалай түсуге болады?' },
  { ru: 'Где Дворец молодёжи?', kk: 'Жастар сарайы қайда?' },
  { ru: 'Хочу работать с детьми', kk: 'Балалармен жұмыс істегім келеді' },
  { ru: 'Где подработать подростку?', kk: 'Жасөспірім қайда қосымша жұмыс таба алады?' },
  { ru: 'Куда сходить погулять в выходные?', kk: 'Демалыста қайда серуендеуге болады?' },
]

/** Установочный файл Android-приложения: GitHub Actions (apk.yml) собирает его при каждом обновлении, ссылка ведёт на последнюю сборку */
export const APK_URL = 'https://github.com/waengshi/youthera-semey/releases/latest/download/youthera-semey.apk'
/** Открыто ли внутри Android-приложения (Capacitor добавляет этот объект сам) */
const inApp = () => Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())

/**
 * Рисунок Семея одной линией: подвесной мост через Иртыш и маршрут школьника вдоль реки.
 * Это образ, а не карта. Анимация — только на нормальных устройствах (GSAP грузится отдельно).
 */
function HeroArt({ label }: { label: string }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (!canAnimate() || !ref.current) return
    let kill: (() => void) | undefined
    let cancelled = false
    void import('gsap').then(({ gsap }) => {
      if (cancelled || !ref.current) return
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
        tl.from('.hl', { strokeDashoffset: 1, duration: 1.1, stagger: 0.04 })
          .from('.route-line', { strokeDashoffset: 1, duration: 1.2 }, '-=0.5')
          .from('.hs', { scale: 0, transformOrigin: '50% 50%', duration: 0.35, stagger: 0.18, ease: 'back.out(2)' }, '-=0.7')
      }, ref)
      kill = () => ctx.revert()
    }).catch(() => { /* анимация не загрузилась — рисунок и так виден целиком */ })
    return () => { cancelled = true; kill?.() }
  }, [])

  // Тросы висят на основном кабеле (квадратичная кривая от пилона к пилону) до настила
  const hangers = Array.from({ length: 13 }, (_, i) => 262 + i * 13)
  const cableY = (x: number) => { const t = (x - 250) / 180; return 104 + 184 * t * (1 - t) }
  return (
    <svg ref={ref} viewBox="0 0 640 380" role="img" aria-label={label} className="hero-art">
      {/* дальний берег */}
      <path className="hl thin" pathLength={1} d="M0 176 H110 V160 H128 V150 H146 V164 H170 V176 H520 V158 H540 V146 H556 V160 H578 V176 H640" />
      {/* река */}
      <path className="river-fill" d="M0 214 C120 200 220 226 330 212 S540 198 640 214 V268 C540 252 430 278 320 266 S110 256 0 270 Z" />
      <path className="hl wave" pathLength={1} d="M40 232 c14 -6 28 6 42 0 s28 -6 42 0" />
      <path className="hl wave" pathLength={1} d="M420 244 c14 -6 28 6 42 0 s28 -6 42 0" />
      <path className="hl wave" pathLength={1} d="M230 252 c14 -6 28 6 42 0" />
      {/* подвесной мост */}
      <path className="hl" pathLength={1} d="M150 196 H540" />
      <path className="hl" pathLength={1} d="M250 196 V98 M430 196 V98 M242 108 H258 M422 108 H438" />
      <path className="hl" pathLength={1} d="M150 178 Q210 150 250 104 Q340 196 430 104 Q470 150 540 178" />
      {hangers.map((x) => <path key={x} className="hl thin" pathLength={1} d={`M${x} ${cableY(x).toFixed(1)} V196`} />)}
      {/* маршрут вдоль реки */}
      <path className="route-line" pathLength={1} d="M46 344 C150 300 190 352 284 318 S430 282 520 300 S600 330 612 304" />
      {[[46, 344, '1'], [284, 318, '2'], [520, 300, '3']].map(([x, y, n]) => (
        <g key={n} className="hs" transform={`translate(${x} ${y})`}>
          <circle r="15" className="stop" />
          <text textAnchor="middle" dy="5" className="stop-n">{n}</text>
        </g>
      ))}
    </svg>
  )
}

export default function Home() {
  const { t, L, lang } = useLang()
  const { data } = useData()
  const official = data.organizations.filter((o) => o.status === 'official' || o.status === 'verified').length
  const osm = data.organizations.filter((o) => o.status === 'osm').length

  const flow = [
    { n: 1, title: t('flow1t'), d: t('flow1d') },
    { n: 2, title: t('flow2t'), d: t('flow2d') },
    { n: 3, title: t('flow3t'), d: t('flow3d') },
  ]

  return (
    <div className="home">
      <section className="hero wrap">
        <div className="hero-text">
          <p className="kicker">{t('heroKicker')}</p>
          <h1 className="h1" dangerouslySetInnerHTML={{ __html: t('heroTitle') }} />
          <p className="sub">{t('heroSub')}</p>
          <div className="hero-ctas">
            <Link className="btn" to="/mentor">{t('heroCta')}</Link>
            <Link className="btn ghost" to="/map">{t('heroMap')}</Link>
          </div>
          <p className="fact">{t('heroFact', { n: data.organizations.length })}</p>
        </div>
        <div className="hero-pic"><HeroArt label={lang === 'kk' ? 'Ертіс өзені үстіндегі аспалы көпір және оқушы маршруты' : 'Подвесной мост через Иртыш и маршрут школьника вдоль реки'} /></div>
      </section>

      <div className="orn" aria-hidden="true" />

      <section className="section wrap">
        <h2 className="h2">{t('askTitle')}</h2>
        <p className="sub">{t('askSub')}</p>
        <div className="ask-row">
          {ASK.map((q) => (
            <Link key={q.ru} className="ask" to={`/mentor?ask=${encodeURIComponent(L(q))}`}>{L(q)}</Link>
          ))}
        </div>
      </section>

      <section className="section wrap">
        <h2 className="h2">{L({ ru: 'Ещё в YouthEra', kk: 'YouthEra-да тағы не бар' })}</h2>
        <div className="more">
          <Link className="more-card" to="/jobs">
            <strong>{L({ ru: 'Работа для подростков', kk: 'Жасөспірімдерге жұмыс' })}</strong>
            <span>{L({ ru: 'Что разрешает закон с 14 и 16 лет, проверенные вакансии, шаблон отклика и как добраться до работодателя.', kk: '14 және 16 жастан заң неге рұқсат етеді, тексерілген бос орындар, өтінім үлгісі және жұмыс берушіге қалай жету.' })}</span>
            <span className="more-go">{L({ ru: 'Открыть →', kk: 'Ашу →' })}</span>
          </Link>
          <Link className="more-card" to="/city">
            <strong>{L({ ru: 'Город: парки и места', kk: 'Қала: саябақтар мен орындар' })}</strong>
            <span>{L({ ru: 'Парки, подвесной мост, «Сильнее смерти», музеи и готовая прогулка по центру с маршрутом в 2GIS.', kk: 'Саябақтар, аспалы көпір, «Өлімнен де күшті», мұражайлар және 2GIS маршруты бар орталық бойынша дайын серуен.' })}</span>
            <span className="more-go">{L({ ru: 'Открыть →', kk: 'Ашу →' })}</span>
          </Link>
          {!inApp() && (
            <a className="more-card" href={APK_URL} rel="noopener">
              <strong>{L({ ru: 'Приложение для Android', kk: 'Android қосымшасы' })}</strong>
              <span>{L({ ru: 'Тот же YouthEra без браузера: открывается мгновенно и работает без интернета (кроме карты и вакансий). Файл APK, около 5 МБ.', kk: 'Браузерсіз сол YouthEra: лезде ашылады және интернетсіз жұмыс істейді (карта мен бос орындардан басқа). APK файлы, шамамен 5 МБ.' })}</span>
              <span className="more-go">{L({ ru: 'Скачать APK ↓', kk: 'APK жүктеу ↓' })}</span>
            </a>
          )}
        </div>
      </section>

      <section className="section wrap">
        <h2 className="h2">{t('flowTitle')}</h2>
        <ol className="flow">
          {flow.map((s) => (
            <li key={s.n}>
              <span className="flow-n">{s.n}</span>
              <h3 className="h3">{s.title}</h3>
              <p className="note">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section wrap">
        <h2 className="h2">{t('pathsTitle')}</h2>
        <p className="sub">{t('pathsSub')}</p>
        <ul className="path-rows">
          {data.paths.map((p) => {
            const places = data.organizations.filter((o) => o.paths.includes(p.id)).length
            return (
              <li key={p.id}>
                <Link to={`/paths/${p.id}`} className="path-row" style={{ ['--pc' as string]: `var(--p-${p.id})` }}>
                  <span className="path-name">{L(p.name)}</span>
                  <span className="path-sum">{L(p.summary)}</span>
                  <span className="path-meta">{t('places')}: {places}</span>
                  <ChevIcon />
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="section wrap">
        <div className="honest">
          <h2 className="h3">{t('honestTitle')}</h2>
          <p>{t('honestText')} {t('honestStats', { o: official, m: osm })}</p>
          <div className="row">
            <Link className="btn small ghost" to="/sources">{t('navSources')}</Link>
            <Link className="btn small ghost" to="/organizations">{t('navList')}</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
