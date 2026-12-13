// Встроенная проверенная копия данных. Сайт работает на ней, если база недоступна.
// Те же записи загружаются в Supabase командой `npm run seed:sql` (см. docs/DATA.md).
import categories from './categories.json'
import organizations from './organizations.json'
import paths from './paths.json'
import opportunities from './opportunities.json'
import stats from './stats.json'
import vacancies from './vacancies.json'
import type { Dataset } from '../lib/types'

/** Дата последней сверки встроенной копии с источниками */
export const BUNDLED_CHECKED_AT = '2026-12-13'

export const bundledDataset: Dataset = {
  categories,
  organizations,
  paths,
  opportunities,
  stats,
  vacancies,
} as Dataset
