-- YouthEra Семей: схема данных и правила доступа (Row Level Security)
--
-- Модель доступа:
--   * анонимный посетитель (роль anon) читает ТОЛЬКО опубликованные несекретные записи;
--   * редактировать могут только участники команды из таблицы team_members (роль authenticated + запись в team_members);
--   * pilot_feedback: анонимные ответы пилота, посетитель может только добавить строку, читать — только команда.
-- Персональные данные школьников не собираются: нет имён, телефонов, почты, IP.

-- ---------- справочники ----------
create table public.categories (
  id        text primary key check (id ~ '^[a-z][a-z0-9_-]{1,40}$'),
  name_ru   text not null,
  name_kk   text not null,
  color     text not null default '#35E0F2' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  sort      int  not null default 0
);

create table public.sources (
  id          text primary key check (id ~ '^[a-z][a-z0-9_-]{1,40}$'),
  name        text not null,
  url         text not null check (url ~ '^https://'),
  kind        text not null check (kind in ('official', 'open_data', 'osm', 'team')),
  license     text,
  notes       text,
  checked_at  date not null
);

-- ---------- организации ----------
create table public.organizations (
  id            text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  category_id   text not null references public.categories (id),
  path_ids      text[] not null default '{}',
  city          text not null default 'semey',
  name_ru       text not null,
  name_kk       text not null,
  about_ru      text not null default '',
  about_kk      text not null default '',
  address_ru    text not null default '',
  address_kk    text not null default '',
  lat           double precision not null check (lat between 40 and 56),
  lng           double precision not null check (lng between 46 and 88),
  website       text check (website is null or website ~ '^https?://'),
  phone         text,
  email         text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  min_age       int check (min_age is null or min_age between 6 and 30),
  max_age       int check (max_age is null or max_age between 6 and 99),
  status        text not null check (status in ('verified', 'official', 'osm', 'demo')),
  checked_at    date not null,
  source_id     text references public.sources (id),
  source_links  jsonb not null default '[]'::jsonb check (jsonb_typeof(source_links) = 'array'),
  is_published  boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index organizations_category_idx on public.organizations (category_id);
create index organizations_published_idx on public.organizations (is_published);

-- ---------- профессиональные маршруты ----------
create table public.career_paths (
  id                 text primary key check (id ~ '^[a-z][a-z0-9_-]{1,40}$'),
  name_ru            text not null,
  name_kk            text not null,
  summary_ru         text not null default '',
  summary_kk         text not null default '',
  big_city_next_ru   text not null default '',
  big_city_next_kk   text not null default '',
  hh_query_ru        text not null default '',
  hh_query_kk        text not null default '',
  color              text not null default '#35E0F2' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  category_ids       text[] not null default '{}',
  sort               int not null default 0,
  is_published       boolean not null default false,
  updated_at         timestamptz not null default now()
);

create table public.skills (
  id        text primary key,
  path_id   text not null references public.career_paths (id) on delete cascade,
  sort      int  not null default 0,
  name_ru   text not null,
  name_kk   text not null
);
create index skills_path_idx on public.skills (path_id);

create table public.career_missions (
  id              text primary key,
  path_id         text not null references public.career_paths (id) on delete cascade,
  sort            int  not null default 0,
  title_ru        text not null,
  title_kk        text not null,
  description_ru  text not null default '',
  description_kk  text not null default '',
  hours           int  not null default 1 check (hours between 0 and 40),
  min_age         int  not null default 12 check (min_age between 6 and 30),
  is_published    boolean not null default false,
  updated_at      timestamptz not null default now()
);
create index career_missions_path_idx on public.career_missions (path_id);

-- ---------- возможности ----------
create table public.opportunities (
  id               text primary key,
  path_id          text not null references public.career_paths (id),
  organization_id  text references public.organizations (id) on delete set null,
  category_id      text references public.categories (id),
  title_ru         text not null,
  title_kk         text not null,
  description_ru   text,
  description_kk   text,
  city             text not null default 'semey',
  format           text not null check (format in ('offline', 'online')),
  cost             text not null default 'unknown' check (cost in ('free', 'paid', 'unknown')),
  min_age          int  not null check (min_age between 6 and 30),
  max_age          int check (max_age is null or max_age between 6 and 99),
  hours_per_week   int  not null check (hours_per_week between 0 and 40),
  url              text check (url is null or url ~ '^https://'),
  status           text not null check (status in ('verified', 'official', 'osm', 'demo')),
  checked_at       date not null,
  source_id        text references public.sources (id),
  source_links     jsonb not null default '[]'::jsonb check (jsonb_typeof(source_links) = 'array'),
  is_published     boolean not null default false,
  updated_at       timestamptz not null default now()
);
create index opportunities_path_idx on public.opportunities (path_id);
create index opportunities_org_idx on public.opportunities (organization_id);
create index opportunities_category_idx on public.opportunities (category_id);
create index opportunities_source_idx on public.opportunities (source_id);
create index organizations_source_idx on public.organizations (source_id);

-- ---------- официальная статистика (снимок с датой проверки) ----------
create table public.regional_stats (
  id          text primary key,
  region_ru   text not null,
  region_kk   text not null,
  indicator   text not null check (indicator in ('wage', 'unemployment')),
  value       numeric not null,
  unit        text not null check (unit in ('kzt', 'percent')),
  period_ru   text not null,
  period_kk   text not null,
  source_url  text not null check (source_url ~ '^https://'),
  checked_at  date not null
);

-- ---------- команда ----------
-- Добавляет участника администратор проекта через SQL Editor (см. docs/TEAM.md). Посетителям недоступно.
create table public.team_members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        text not null default 'editor' check (role in ('editor', 'admin')),
  created_at  timestamptz not null default now()
);

-- ---------- анонимные ответы пилота ----------
create table public.pilot_feedback (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  city        text not null default 'semey' check (city in ('semey')),
  grade       int  not null check (grade between 8 and 11),
  path_id     text not null check (path_id in ('tech', 'food', 'craft', 'care', 'biz')),
  lang        text not null default 'ru' check (lang in ('ru', 'kk')),
  pre_count   text check (pre_count in ('0', '1–2', '3–4', '5+')),
  pre_clear   int  check (pre_clear between 1 and 5),
  post_count  text check (post_count in ('0', '1–2', '3–4', '5+')),
  post_clear  int  check (post_clear between 1 and 5),
  will_do     text check (will_do in ('all', 'one', 'none'))
);

-- ---------- updated_at ----------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger organizations_touch before update on public.organizations for each row execute function public.touch_updated_at();
create trigger career_paths_touch before update on public.career_paths for each row execute function public.touch_updated_at();
create trigger career_missions_touch before update on public.career_missions for each row execute function public.touch_updated_at();
create trigger opportunities_touch before update on public.opportunities for each row execute function public.touch_updated_at();

-- ======================================================================
-- Row Level Security
-- ======================================================================
alter table public.categories      enable row level security;
alter table public.sources         enable row level security;
alter table public.organizations   enable row level security;
alter table public.career_paths    enable row level security;
alter table public.skills          enable row level security;
alter table public.career_missions enable row level security;
alter table public.opportunities   enable row level security;
alter table public.regional_stats  enable row level security;
alter table public.team_members    enable row level security;
alter table public.pilot_feedback  enable row level security;

-- Участник команды видит только свою строку: этого достаточно, чтобы политики ниже проверили права.
create policy "team: see own membership" on public.team_members
  for select to authenticated
  using ( user_id = (select auth.uid()) );

-- Шаблон проверки «редактор команды», без SECURITY DEFINER:
--   exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid()))

-- Справочники и статистика: читать могут все, менять — только команда
do $$
declare t text;
begin
  foreach t in array array['categories', 'sources', 'regional_stats', 'skills'] loop
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format($p$create policy "team insert" on public.%I for insert to authenticated
      with check (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))$p$, t);
    execute format($p$create policy "team update" on public.%I for update to authenticated
      using (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))
      with check (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))$p$, t);
    execute format($p$create policy "team delete" on public.%I for delete to authenticated
      using (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))$p$, t);
  end loop;
end $$;

-- Таблицы с флагом публикации: посетитель видит только is_published, команда — всё
do $$
declare t text;
begin
  foreach t in array array['organizations', 'career_paths', 'career_missions', 'opportunities'] loop
    execute format('create policy "public read published" on public.%I for select to anon using (is_published)', t);
    execute format($p$create policy "read published or team" on public.%I for select to authenticated
      using (is_published or exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))$p$, t);
    execute format($p$create policy "team insert" on public.%I for insert to authenticated
      with check (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))$p$, t);
    execute format($p$create policy "team update" on public.%I for update to authenticated
      using (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))
      with check (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))$p$, t);
    execute format($p$create policy "team delete" on public.%I for delete to authenticated
      using (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))$p$, t);
  end loop;
end $$;

-- Ответы пилота: добавлять может любой посетитель (ограничения — в CHECK), читать — только команда
create policy "anyone can add anonymous feedback" on public.pilot_feedback
  for insert to anon, authenticated
  with check (true);
create policy "team reads feedback" on public.pilot_feedback
  for select to authenticated
  using ( exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())) );

-- ======================================================================
-- Права ролей Data API (явно, не полагаясь на настройки по умолчанию)
-- ======================================================================
revoke all on all tables in schema public from anon, authenticated;

grant select on public.categories, public.sources, public.organizations, public.career_paths,
  public.skills, public.career_missions, public.opportunities, public.regional_stats
  to anon, authenticated;
grant insert, update, delete on public.categories, public.sources, public.organizations, public.career_paths,
  public.skills, public.career_missions, public.opportunities, public.regional_stats
  to authenticated;

grant select on public.team_members to authenticated;

grant insert on public.pilot_feedback to anon, authenticated;
grant select on public.pilot_feedback to authenticated;

revoke execute on function public.touch_updated_at() from public, anon, authenticated;
