// Генерирует supabase/seed.sql из проверенной копии данных в src/data/*.json.
// Один источник правды: встроенная копия сайта и база содержат одни и те же записи.
// Запуск: npm run seed:sql
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => JSON.parse(readFileSync(join(root, 'src/data', f), 'utf8'))

const categories = read('categories.json')
const organizations = read('organizations.json')
const paths = read('paths.json')
const opportunities = read('opportunities.json')
const stats = read('stats.json')
const vacancies = read('vacancies.json')

const q = (v) => {
  if (v === null || v === undefined || v === '') return 'null'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  return `'${String(v).replace(/'/g, "''")}'`
}
const arr = (a) => `array[${(a || []).map(q).join(', ')}]::text[]`
const json = (v) => `${q(JSON.stringify(v ?? []))}::jsonb`
const rows = (table, cols, list) =>
  `insert into public.${table} (${cols.join(', ')}) values\n` +
  list.map((r) => '  (' + r.join(', ') + ')').join(',\n') +
  `\non conflict (id) do update set ${cols.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ')};\n`

// Реестр источников: по нему видно, откуда пришла каждая запись
const sources = [
  ['osm', 'OpenStreetMap (через Nominatim)', 'https://www.openstreetmap.org/copyright', 'osm', 'ODbL 1.0', 'Название и координаты; ссылка на объект в source_links'],
  ['official-site', 'Официальные сайты организаций', 'https://shakarim.university', 'official', null, 'Контакты сверены с сайтом организации'],
  ['gov-kz', 'gov.kz: страницы госорганов', 'https://www.gov.kz/memleket/entities/abay-semey', 'official', null, 'Контакты акимата'],
  ['stat-gov-kz', 'Бюро национальной статистики', 'https://stat.gov.kz/ru/region/abay/', 'open_data', null, 'Зарплаты и безработица по регионам'],
  ['enbek', 'Enbek.kz / Skills Enbek', 'https://skills.enbek.kz', 'official', null, 'Бесплатные курсы Министерства труда'],
  ['bilimland', 'BilimLand', 'https://bilimland.kz', 'official', null, 'Образовательная платформа'],
  ['team', 'Команда YouthEra', 'https://github.com/waengshi/youthera-semey', 'team', null, 'Идеи форматов и миссии'],
]
const sourceOf = (rec) => {
  const urls = (rec.sources || []).map((s) => s.url).join(' ')
  if (rec.status === 'demo') return 'team'
  if (urls.includes('gov.kz')) return 'gov-kz'
  if (urls.includes('enbek')) return 'enbek'
  if (urls.includes('bilimland')) return 'bilimland'
  if (rec.status === 'official') return 'official-site'
  return 'osm'
}

let sql = `-- СГЕНЕРИРОВАНО scripts/build-seed.mjs из src/data/*.json. Не редактируйте вручную.\n-- Дата проверки данных указана в каждой записи (checked_at).\n\n`

sql += rows('sources', ['id', 'name', 'url', 'kind', 'license', 'notes', 'checked_at'],
  sources.map((s) => [...s.map(q), q('2026-12-13')]))

sql += '\n' + rows('categories', ['id', 'name_ru', 'name_kk', 'color', 'sort'],
  categories.map((c) => [q(c.id), q(c.name.ru), q(c.name.kk), q(c.color), q(c.sort)]))

sql += '\n' + rows('organizations',
  ['id', 'category_id', 'path_ids', 'city', 'name_ru', 'name_kk', 'about_ru', 'about_kk', 'address_ru', 'address_kk',
    'lat', 'lng', 'website', 'phone', 'email', 'min_age', 'max_age', 'status', 'checked_at', 'source_id', 'source_links', 'is_published'],
  organizations.map((o) => [q(o.id), q(o.category), arr(o.paths), q(o.city), q(o.name.ru), q(o.name.kk), q(o.about.ru), q(o.about.kk),
    q(o.address.ru), q(o.address.kk), q(o.lat), q(o.lng), q(o.website), q(o.phone), q(o.email), q(o.minAge), q(o.maxAge),
    q(o.status), q(o.checkedAt), q(sourceOf(o)), json(o.sources), 'true']))

sql += '\n' + rows('career_paths',
  ['id', 'name_ru', 'name_kk', 'summary_ru', 'summary_kk', 'big_city_next_ru', 'big_city_next_kk', 'hh_query_ru', 'hh_query_kk', 'color', 'category_ids', 'sort', 'is_published'],
  paths.map((p, i) => [q(p.id), q(p.name.ru), q(p.name.kk), q(p.summary.ru), q(p.summary.kk), q(p.bigCityNext.ru), q(p.bigCityNext.kk),
    q(p.hhQuery.ru), q(p.hhQuery.kk), q(p.color), arr(p.categories), q(i + 1), 'true']))

sql += '\n' + rows('skills', ['id', 'path_id', 'sort', 'name_ru', 'name_kk'],
  paths.flatMap((p) => p.skills.map((s, i) => [q(`${p.id}-skill-${i + 1}`), q(p.id), q(i + 1), q(s.ru), q(s.kk)])))

sql += '\n' + rows('career_missions', ['id', 'path_id', 'sort', 'title_ru', 'title_kk', 'description_ru', 'description_kk', 'hours', 'min_age', 'is_published'],
  paths.flatMap((p) => p.missions.map((m) => [q(m.id), q(p.id), q(m.sort), q(m.title.ru), q(m.title.kk), q(m.description.ru), q(m.description.kk), q(m.hours), q(m.minAge), 'true'])))

sql += '\n' + rows('opportunities',
  ['id', 'path_id', 'organization_id', 'category_id', 'title_ru', 'title_kk', 'description_ru', 'description_kk', 'format', 'cost',
    'min_age', 'hours_per_week', 'url', 'status', 'checked_at', 'source_id', 'source_links', 'is_published'],
  opportunities.map((o) => [q(o.id), q(o.path), q(o.organizationId), q(o.category), q(o.title.ru), q(o.title.kk), q(o.description?.ru), q(o.description?.kk),
    q(o.format), q(o.cost), q(o.minAge), q(o.hours), q(o.url), q(o.status), q(o.checkedAt), q(sourceOf(o)), json(o.sources), 'true']))

sql += '\n' + rows('regional_stats', ['id', 'region_ru', 'region_kk', 'indicator', 'value', 'unit', 'period_ru', 'period_kk', 'source_url', 'checked_at'],
  stats.map((s) => [q(s.id), q(s.region.ru), q(s.region.kk), q(s.indicator), q(s.value), q(s.unit), q(s.period.ru), q(s.period.kk), q(s.sourceUrl), q(s.checkedAt)]))

sql += '\n' + rows('vacancies',
  ['id', 'kind', 'in_semey', 'title_ru', 'title_kk', 'employer_ru', 'employer_kk', 'city_ru', 'city_kk', 'area_ru', 'area_kk',
    'address_ru', 'address_kk', 'lat', 'lng', 'min_age', 'schedule_ru', 'schedule_kk', 'pay_ru', 'pay_kk', 'url', 'source_label',
    'posted_at', 'checked_at', 'note_ru', 'note_kk', 'is_published'],
  vacancies.map((v) => [q(v.id), q(v.kind), q(v.inSemey), q(v.title.ru), q(v.title.kk), q(v.employer.ru), q(v.employer.kk), q(v.city.ru), q(v.city.kk),
    q(v.area.ru), q(v.area.kk), q(v.address?.ru), q(v.address?.kk), q(v.lat), q(v.lng), q(v.minAge), q(v.schedule.ru), q(v.schedule.kk),
    q(v.pay.ru), q(v.pay.kk), q(v.url), q(v.sourceLabel), q(v.postedAt), q(v.checkedAt), q(v.note.ru), q(v.note.kk), 'true']))

writeFileSync(join(root, 'supabase/seed.sql'), sql)
console.log(`seed.sql: ${organizations.length} организаций, ${paths.length} маршрутов, ${opportunities.length} возможностей, ${stats.length} показателей, ${vacancies.length} вакансий`)
