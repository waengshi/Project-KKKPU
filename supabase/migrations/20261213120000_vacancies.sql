-- Вакансии для подростков, которые команда проверила вручную.
-- Посетитель видит только опубликованные строки; менять могут только участники команды (team_members).
create table public.vacancies (
  id            text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  kind          text not null check (kind in ('promo', 'food', 'kids', 'volunteer', 'other')),
  in_semey      boolean not null default true,
  title_ru      text not null,
  title_kk      text not null,
  employer_ru   text not null default '',
  employer_kk   text not null default '',
  city_ru       text not null default 'Семей',
  city_kk       text not null default 'Семей',
  area_ru       text not null default '',
  area_kk       text not null default '',
  address_ru    text,
  address_kk    text,
  lat           double precision check (lat is null or lat between 40 and 56),
  lng           double precision check (lng is null or lng between 46 and 88),
  min_age       int not null check (min_age between 14 and 30),
  schedule_ru   text not null default '',
  schedule_kk   text not null default '',
  pay_ru        text not null default '',
  pay_kk        text not null default '',
  url           text not null check (url ~ '^https://'),
  source_label  text not null default '',
  posted_at     date,
  checked_at    date not null,
  note_ru       text not null default '',
  note_kk       text not null default '',
  is_published  boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index vacancies_published_idx on public.vacancies (is_published);
create trigger vacancies_touch before update on public.vacancies for each row execute function public.touch_updated_at();

alter table public.vacancies enable row level security;

create policy "public read published" on public.vacancies for select to anon using (is_published);
create policy "read published or team" on public.vacancies for select to authenticated
  using (is_published or exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())));
create policy "team insert" on public.vacancies for insert to authenticated
  with check (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())));
create policy "team update" on public.vacancies for update to authenticated
  using (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())))
  with check (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())));
create policy "team delete" on public.vacancies for delete to authenticated
  using (exists (select 1 from public.team_members tm where tm.user_id = (select auth.uid())));

revoke all on public.vacancies from anon, authenticated;
grant select on public.vacancies to anon, authenticated;
grant insert, update, delete on public.vacancies to authenticated;
