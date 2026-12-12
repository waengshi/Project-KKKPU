import { supabase } from './supabase'
import { withTimeout } from './net'
import type {
  CareerPath, Category, Dataset, Opportunity, Organization, RegionalStat, SourceRef,
} from './types'

export const DATA_TIMEOUT_MS = 7000
export const CACHE_KEY = 'youthera:dataset:v1'

/* Строки таблиц Supabase (snake_case) → типы приложения */
type Row = Record<string, unknown>
const s = (v: unknown) => (v == null ? '' : String(v))
const n = (v: unknown) => (v == null ? null : Number(v))
const links = (v: unknown): SourceRef[] => (Array.isArray(v) ? (v as SourceRef[]).filter((x) => x && x.url) : [])

export function mapCategory(r: Row): Category {
  return { id: s(r.id) as Category['id'], name: { ru: s(r.name_ru), kk: s(r.name_kk) }, color: s(r.color), sort: Number(r.sort ?? 0) }
}

export function mapOrganization(r: Row): Organization {
  return {
    id: s(r.id),
    category: s(r.category_id) as Organization['category'],
    paths: (r.path_ids as Organization['paths']) ?? [],
    city: s(r.city),
    name: { ru: s(r.name_ru), kk: s(r.name_kk) },
    about: { ru: s(r.about_ru), kk: s(r.about_kk) },
    address: { ru: s(r.address_ru), kk: s(r.address_kk) },
    lat: Number(r.lat),
    lng: Number(r.lng),
    website: (r.website as string) || undefined,
    phone: (r.phone as string) || undefined,
    email: (r.email as string) || undefined,
    minAge: n(r.min_age),
    maxAge: n(r.max_age),
    status: s(r.status) as Organization['status'],
    checkedAt: s(r.checked_at),
    sources: links(r.source_links),
  }
}

export function mapPath(r: Row, skills: Row[], missions: Row[]): CareerPath {
  return {
    id: s(r.id) as CareerPath['id'],
    name: { ru: s(r.name_ru), kk: s(r.name_kk) },
    summary: { ru: s(r.summary_ru), kk: s(r.summary_kk) },
    bigCityNext: { ru: s(r.big_city_next_ru), kk: s(r.big_city_next_kk) },
    hhQuery: { ru: s(r.hh_query_ru), kk: s(r.hh_query_kk) },
    color: s(r.color),
    categories: (r.category_ids as CareerPath['categories']) ?? [],
    skills: skills
      .filter((k) => k.path_id === r.id)
      .sort((a, b) => Number(a.sort) - Number(b.sort))
      .map((k) => ({ ru: s(k.name_ru), kk: s(k.name_kk) })),
    missions: missions
      .filter((m) => m.path_id === r.id)
      .sort((a, b) => Number(a.sort) - Number(b.sort))
      .map((m) => ({
        id: s(m.id), sort: Number(m.sort),
        title: { ru: s(m.title_ru), kk: s(m.title_kk) },
        description: { ru: s(m.description_ru), kk: s(m.description_kk) },
        hours: Number(m.hours), minAge: Number(m.min_age),
      })),
  }
}

export function mapOpportunity(r: Row): Opportunity {
  return {
    id: s(r.id),
    path: s(r.path_id) as Opportunity['path'],
    title: { ru: s(r.title_ru), kk: s(r.title_kk) },
    description: r.description_ru ? { ru: s(r.description_ru), kk: s(r.description_kk) } : undefined,
    format: s(r.format) as Opportunity['format'],
    cost: s(r.cost) as Opportunity['cost'],
    minAge: Number(r.min_age),
    hours: Number(r.hours_per_week),
    url: (r.url as string) || undefined,
    organizationId: (r.organization_id as string) || null,
    category: (r.category_id as Opportunity['category']) || null,
    status: s(r.status) as Opportunity['status'],
    checkedAt: s(r.checked_at),
    sources: links(r.source_links),
  }
}

export function mapStat(r: Row): RegionalStat {
  return {
    id: s(r.id),
    region: { ru: s(r.region_ru), kk: s(r.region_kk) },
    indicator: s(r.indicator) as RegionalStat['indicator'],
    value: Number(r.value),
    unit: s(r.unit) as RegionalStat['unit'],
    period: { ru: s(r.period_ru), kk: s(r.period_kk) },
    sourceUrl: s(r.source_url),
    checkedAt: s(r.checked_at),
  }
}

/**
 * Загружает опубликованные данные из Supabase. RLS отдаёт анонимному посетителю
 * только строки с is_published = true. Любая ошибка или тайм-аут → исключение,
 * а вызывающий код показывает кэш или встроенную копию.
 */
export async function fetchLiveDataset(): Promise<{ data: Dataset; updatedAt: string }> {
  if (!supabase) throw new Error('not_configured')
  const db = supabase
  return withTimeout(async (signal) => {
    const q = (table: string) => db.from(table).select('*').abortSignal(signal)
    const [cats, orgs, paths, skills, missions, opps, stats] = await Promise.all([
      q('categories'), q('organizations'), q('career_paths'), q('skills'),
      q('career_missions'), q('opportunities'), q('regional_stats'),
    ])
    for (const res of [cats, orgs, paths, skills, missions, opps, stats]) {
      if (res.error) throw new Error(res.error.message)
    }
    const orgRows = (orgs.data ?? []) as Row[]
    if (orgRows.length === 0) throw new Error('empty')
    const data: Dataset = {
      categories: (cats.data as Row[]).map(mapCategory).sort((a, b) => a.sort - b.sort),
      organizations: orgRows.map(mapOrganization),
      paths: (paths.data as Row[])
        .sort((a, b) => Number(a.sort) - Number(b.sort))
        .map((p) => mapPath(p, skills.data as Row[], missions.data as Row[])),
      opportunities: (opps.data as Row[]).map(mapOpportunity),
      stats: (stats.data as Row[]).map(mapStat),
    }
    const updatedAt = orgRows
      .map((r) => s(r.updated_at))
      .filter(Boolean)
      .sort()
      .pop() || new Date().toISOString()
    return { data, updatedAt }
  }, DATA_TIMEOUT_MS)
}
