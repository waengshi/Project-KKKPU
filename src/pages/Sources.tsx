import { useLang, fmtDate } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { DataBar } from '../components/DataBar'
import { StatusBadge } from '../components/Status'
import { ExtIcon } from '../components/Icons'
import type { Verification } from '../lib/types'

declare const __BUILD_TIME__: string
declare const __COMMIT__: string

type Api = { name: string; url: string; state: 'on' | 'link' | 'off'; ru: string; kk: string }

// Что реально подключено. Подробности и обоснование — в docs/API_RESEARCH.md
const APIS: Api[] = [
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', state: 'on',
    ru: 'Подложка карты (tile.openstreetmap.org) и координаты организаций (выгружены через Nominatim, у каждой точки — ссылка на объект OSM).',
    kk: 'Карта негізі (tile.openstreetmap.org) және ұйымдардың координаттары (Nominatim арқылы алынған, әр нүктеде OSM нысанына сілтеме бар).' },
  { name: 'Supabase', url: 'https://supabase.com', state: 'on',
    ru: 'База опубликованных записей и анонимные ответы пилота. Если база недоступна, сайт работает на встроенной копии.',
    kk: 'Жарияланған жазбалар базасы және пилоттың жасырын жауаптары. База қолжетімсіз болса, сайт кіріктірілген көшірмемен жұмыс істейді.' },
  { name: 'stat.gov.kz', url: 'https://stat.gov.kz/ru/region/abay/', state: 'on',
    ru: 'Зарплаты и безработица для сравнения «остаться или уехать». Цифры сверены вручную и хранятся с датой проверки.',
    kk: '«Қалу ма, кету ме» салыстыруына арналған жалақы мен жұмыссыздық. Сандар қолмен тексеріліп, тексерілген күнімен сақталады.' },
  { name: 'hh.kz', url: 'https://hh.kz/search/vacancy?area=185', state: 'link',
    ru: 'Только ссылки на поиск вакансий в Семее. API hh требует регистрации приложения, а его условия запрещают копировать вакансии в свою базу.',
    kk: 'Тек Семейдегі бос орындарды іздеуге сілтемелер. hh API қосымшаны тіркеуді талап етеді, ал шарттары бос орындарды өз базаңа көшіруге тыйым салады.' },
  { name: 'Enbek.kz / Skills Enbek', url: 'https://www.enbek.kz', state: 'link',
    ru: 'Ссылки на электронную биржу труда и бесплатные курсы Министерства труда.',
    kk: 'Электрондық еңбек биржасына және Еңбек министрлігінің тегін курстарына сілтемелер.' },
  { name: 'testcenter.kz', url: 'https://testcenter.kz', state: 'link',
    ru: 'BAGYT даёт ссылки на Национальный центр тестирования и бесплатное пробное ЕНТ. Даты и правила ЕНТ на сайте не хранятся: они меняются каждый год.',
    kk: 'BAGYT Ұлттық тестілеу орталығына және тегін сынақ ҰБТ-ға сілтеме береді. ҰБТ мерзімдері мен ережелері сайтта сақталмайды: олар жыл сайын өзгереді.' },
  { name: '2GIS / Google Maps / Яндекс Карты', url: 'https://2gis.kz/semey', state: 'link',
    ru: 'Кнопки «Как добраться»: маршрут от твоего места строит сам сервис карт. Сайт местоположение не запрашивает и не хранит.',
    kk: '«Қалай жетуге болады» батырмалары: орныңнан маршрутты карта сервисінің өзі құрады. Сайт орналасқан жеріңді сұрамайды және сақтамайды.' },
  { name: 'Википедия', url: 'https://ru.wikipedia.org/wiki/Подвесной_мост_в_городе_Семей', state: 'on',
    ru: 'Факты о мосте, монументе «Сильнее смерти» и Ямышевских воротах (даты, размеры) — проверенный снимок со ссылкой в карточке места.',
    kk: 'Көпір, «Өлімнен де күшті» монументі және Ямышев қақпасы туралы деректер (күндер, өлшемдер) — орын карточкасындағы сілтемесі бар тексерілген көшірме.' },
  { name: 'Enbek.kz, Qyzmet, hh.kz, Kaspi Работа', url: 'https://www.enbek.kz/ru/search/vacancy?tag=school&region_id=10', state: 'link',
    ru: 'Вакансии для подростков: открытых API нет, поэтому даём ссылки с фильтрами по Семею и вручную проверяем отдельные вакансии (с датой проверки).',
    kk: 'Жасөспірімдерге бос орындар: ашық API жоқ, сондықтан Семей сүзгісі бар сілтемелер береміз және жекелеген бос орындарды қолмен тексереміз (тексерілген күнімен).' },
  { name: 'data.egov.kz', url: 'https://data.egov.kz', state: 'off',
    ru: 'Не подключено: нужен API-ключ, а наборов по колледжам и молодёжным центрам Семея на портале не нашлось.',
    kk: 'Қосылмаған: API кілті керек, ал порталда Семейдің колледждері мен жастар орталықтары бойынша жиынтықтар табылмады.' },
  { name: 'Нейросети / Нейрожелілер (ChatGPT, Claude…)', url: 'https://github.com/waengshi/youthera-semey/tree/main/src/mentor', state: 'off',
    ru: 'Не подключены: они платные за каждый ответ и могут выдумывать факты. BAGYT — собственный помощник проекта: правила и база знаний в коде, работает прямо в браузере, бесплатно и без отправки вопросов на чужие серверы.',
    kk: 'Қосылмаған: әр жауап үшін ақылы және фактілерді ойдан шығаруы мүмкін. BAGYT — жобаның өз көмекшісі: ережелер мен білім базасы кодта, тікелей браузерде, тегін және сұрақтарды бөгде серверлерге жібермей жұмыс істейді.' },
]

export default function Sources() {
  const { t, L, lang } = useLang()
  const { data } = useData()
  const counts = (['verified', 'official', 'osm', 'demo'] as Verification[]).map((s) => ({
    s, orgs: data.organizations.filter((o) => o.status === s).length, opps: data.opportunities.filter((o) => o.status === s).length,
  }))
  const stateLabel = { on: lang === 'kk' ? 'қосылған' : 'подключено', link: lang === 'kk' ? 'тек сілтеме' : 'только ссылки', off: lang === 'kk' ? 'қосылмаған' : 'не подключено' }
  const money = (v: number, unit: string) => (unit === 'kzt' ? new Intl.NumberFormat('ru-RU').format(v) + ' ₸' : String(v).replace('.', ',') + '%')

  return (
    <div className="wrap" style={{ paddingTop: 24 }}>
      <h1 className="h2">{t('sourcesTitle')}</h1>
      <DataBar />

      <div className="label">{lang === 'kk' ? 'Сенімділік мәртебелері' : 'Статусы достоверности'}</div>
      <div className="grid">
        {counts.map(({ s, orgs, opps }) => (
          <div className="card" key={s}>
            <StatusBadge status={s} />
            <p className="note">{t(`st_${s}_d`)}</p>
            <p className="note" style={{ marginTop: 6 }}><b style={{ color: 'var(--ink)' }}>{orgs}</b> {lang === 'kk' ? 'ұйым' : 'организаций'} · <b style={{ color: 'var(--ink)' }}>{opps}</b> {lang === 'kk' ? 'мүмкіндік' : 'возможностей'}</p>
          </div>
        ))}
      </div>

      <div className="label">{lang === 'kk' ? 'Сыртқы қызметтер' : 'Внешние сервисы'}</div>
      <div className="stack">
        {APIS.map((a) => (
          <div className="card" key={a.name} style={{ padding: 14 }}>
            <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="h3" style={{ textDecoration: 'none' }}>{a.name} <ExtIcon /></a>
              <span className={'status ' + (a.state === 'on' ? 'verified' : a.state === 'link' ? 'official' : 'demo')}>{stateLabel[a.state]}</span>
            </div>
            <p className="note">{lang === 'kk' ? a.kk : a.ru}</p>
          </div>
        ))}
      </div>

      <div className="label">{lang === 'kk' ? 'Статистика' : 'Статистика'}</div>
      <div className="table-scroll"><table className="table" style={{ marginTop: 0 }}>
        <thead><tr><th>{lang === 'kk' ? 'Өңір' : 'Регион'}</th><th>{lang === 'kk' ? 'Көрсеткіш' : 'Показатель'}</th><th>{lang === 'kk' ? 'Мәні' : 'Значение'}</th><th>{t('sources')}</th></tr></thead>
        <tbody>
          {data.stats.map((s) => (
            <tr key={s.id}>
              <td>{L(s.region)}</td>
              <td>{s.indicator === 'wage' ? t('rWage') : t('rUnemp')}<small>{L(s.period)}</small></td>
              <td>{money(s.value, s.unit)}</td>
              <td><a href={s.sourceUrl} target="_blank" rel="noopener noreferrer">stat.gov.kz</a><small>{t('checked')}: {fmtDate(s.checkedAt)}</small></td>
            </tr>
          ))}
        </tbody>
      </table></div>

      <p className="note" style={{ marginTop: 24 }}>
        {lang === 'kk' ? 'Нұсқа' : 'Версия'}: {__COMMIT__} · {lang === 'kk' ? 'жинақталды' : 'сборка'} {fmtDate(__BUILD_TIME__)} ·{' '}
        {import.meta.env.VITE_REPO_URL ? <a href={import.meta.env.VITE_REPO_URL} target="_blank" rel="noopener noreferrer">GitHub</a> : null}
      </p>
    </div>
  )
}
