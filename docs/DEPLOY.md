# Выкладка: Render + Supabase

## Как устроено

```
GitHub (main) ──push──▶ Render Static Site ──CDN, HTTPS──▶ посетители
                              │ npm ci && npm run build → dist/
                              │ переменные VITE_* вшиваются при сборке
Браузер посетителя ──publishable key──▶ Supabase (Postgres + RLS)
                   ──────────────────▶ tile.openstreetmap.org (подложка карты)
```

Сервера приложения нет: сайт статический, данные читаются из Supabase прямо в браузере, а доступ
ограничивают политики RLS. Если Supabase недоступен, сайт работает на встроенной копии данных.

## Render (Static Site)

Настройки описаны в `render.yaml`:

| Параметр | Значение |
|---|---|
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist` |
| Ветка | `main`, автодеплой на каждый коммит |
| SPA | rewrite `/*` → `/index.html` (прямые ссылки и обновление страницы работают) |
| HTTPS | автоматически, сертификат Render |
| Заголовки | CSP, X-Frame-Options, nosniff, Referrer-Policy, кэш для `/assets/*` |

### Первая выкладка (один раз)

1. https://dashboard.render.com → **New** → **Blueprint** → подключить GitHub → выбрать репозиторий.
2. Render прочитает `render.yaml` и спросит значения переменных с `sync: false`:
   - `VITE_SUPABASE_URL` — Project URL из Supabase;
   - `VITE_SUPABASE_PUBLISHABLE_KEY` — publishable-ключ (`sb_publishable_…`);
   - `VITE_REPO_URL` — ссылка на репозиторий.
   Можно оставить первые две пустыми — сайт соберётся и будет работать на встроенной копии.
3. **Deploy Blueprint** → дождаться статуса **Deployed** → сайт на https://youthera-semey.onrender.com.

Изменили переменные окружения → нужна новая сборка: **Manual Deploy → Deploy latest commit**
(переменные `VITE_*` вшиваются в момент сборки).

## Supabase

1. Создать проект (регион ближе к Казахстану — например, Frankfurt `eu-central-1`).
2. SQL Editor → выполнить `supabase/migrations/20261213000000_init_schema.sql`.
3. SQL Editor → выполнить `supabase/seed.sql`.
4. Project Settings → API Keys → скопировать publishable-ключ; Project URL — там же.
5. Advisors → Security: не должно быть ошибок про выключенный RLS.
6. Добавить значения в Render (см. выше) и пересобрать.

Проверка RLS после выкладки (в терминале, ключ — publishable):
```bash
# Должно вернуть опубликованные организации
curl "$VITE_SUPABASE_URL/rest/v1/organizations?select=id&limit=3" -H "apikey: $VITE_SUPABASE_PUBLISHABLE_KEY"
# Должно вернуть пустой список или ошибку доступа: чужие ответы пилота не читаются
curl "$VITE_SUPABASE_URL/rest/v1/pilot_feedback?select=*" -H "apikey: $VITE_SUPABASE_PUBLISHABLE_KEY"
```

## Проверка после каждой выкладки

- Открываются напрямую и после обновления: `/`, `/mentor`, `/route`, `/test` (переадресация на `/mentor`), `/map`, `/organizations`,
  `/organizations/shakarim-university`, `/paths/tech`, `/sources`, несуществующий адрес → 404-страница.
- На странице «Источники» хеш коммита совпадает с последним коммитом `main`.
- С телефона в мобильной сети: разговор с Ертісом доходит до маршрута, карта двигается, список открывается.
