export type Lang = 'ru' | 'kk'
export type Text = { ru: string; kk: string }

export type PathId = 'tech' | 'food' | 'craft' | 'care' | 'biz'
export type CategoryId = 'university' | 'college' | 'youth' | 'culture' | 'city'

/**
 * Статус достоверности записи.
 * verified  — команда подтвердила напрямую у организации (звонок, письмо, визит)
 * official  — контакты сверены с официальным сайтом организации или gov.kz
 * osm       — название и координаты из OpenStreetMap, контакты не подтверждены
 * demo      — пример формата для демонстрации, не конкретное предложение
 */
export type Verification = 'verified' | 'official' | 'osm' | 'demo'

export interface SourceRef {
  label: string
  url: string
}

export interface Category {
  id: CategoryId
  name: Text
  color: string
  sort: number
}

export interface Organization {
  id: string
  category: CategoryId
  paths: PathId[]
  city: string
  name: Text
  about: Text
  address: Text
  lat: number
  lng: number
  website?: string
  phone?: string
  email?: string
  minAge?: number | null
  maxAge?: number | null
  status: Verification
  checkedAt: string
  sources: SourceRef[]
}

export interface Mission {
  id: string
  sort: number
  title: Text
  description: Text
  hours: number
  minAge: number
}

export interface CareerPath {
  id: PathId
  name: Text
  summary: Text
  bigCityNext: Text
  hhQuery: Text
  color: string
  skills: Text[]
  missions: Mission[]
  categories: CategoryId[]
}

export interface Opportunity {
  id: string
  path: PathId
  title: Text
  description?: Text
  format: 'offline' | 'online'
  cost: 'free' | 'paid' | 'unknown'
  minAge: number
  hours: number
  url?: string
  organizationId?: string | null
  category?: CategoryId | null
  status: Verification
  checkedAt: string
  sources: SourceRef[]
}

export interface RegionalStat {
  id: string
  region: Text
  indicator: 'wage' | 'unemployment'
  value: number
  unit: 'kzt' | 'percent'
  period: Text
  sourceUrl: string
  checkedAt: string
}

export interface Dataset {
  categories: Category[]
  organizations: Organization[]
  paths: CareerPath[]
  opportunities: Opportunity[]
  stats: RegionalStat[]
}

/** Откуда пришли данные, которые сейчас на экране */
export type DataOrigin = 'live' | 'cache' | 'bundled'

export interface DatasetState {
  data: Dataset
  origin: DataOrigin
  updatedAt: string
  loading: boolean
  error: string | null
}
