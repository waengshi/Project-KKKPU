# Работа в команде

## Кто что может

| Кто | Что может | Как получает доступ |
|---|---|---|
| Посетитель сайта | Читать опубликованные данные, разговаривать с Ертісом | Ничего не нужно, авторизации нет |
| Любой человек в GitHub | Смотреть код, клонировать, предлагать Pull Request из форка | Репозиторий публичный |
| Участник команды (Collaborator, роль Write) | Создавать ветки, открывать и сливать PR | Приглашение в GitHub |
| Редактор данных | Менять записи в Supabase (RLS) | Строка в `team_members`, см. [DATA.md](DATA.md) |
| Владелец | Настройки GitHub, Render, Supabase | Владелец аккаунтов |

Посетители сайта не получают никакого административного доступа: в браузер попадает только
publishable-ключ Supabase, а писать в базу RLS разрешает только участникам из `team_members`.

## Добавить участника в GitHub Collaborators

1. Откройте репозиторий → **Settings** → **Collaborators** (в разделе Access).
2. **Add people** → введите логин GitHub или почту участника → выберите роль **Write**
   (Maintain/Admin — только тем, кто будет менять настройки).
3. Участник принимает приглашение из письма или на https://github.com/notifications.
4. Проверьте, что участник появился в списке со статусом не «Pending».

## Правило веток

- `main` — то, что сейчас на сайте. Каждый коммит в `main` автоматически выкладывается на Render.
- Работа — только в своих ветках: `feature/<что-делаю>`, `fix/<что-чиню>`, `data/<что-обновляю>`.
- В `main` — только через Pull Request, после зелёной проверки CI (тесты + сборка + проверка секретов).

Рекомендуемая защита `main` (Settings → Branches → Add branch ruleset, Target: `main`):
«Require a pull request before merging», «Require status checks to pass» → выбрать `build`,
«Block force pushes».

## Обычный цикл

```bash
git clone https://github.com/waengshi/youthera-semey.git
cd youthera-semey
npm ci
git switch -c feature/kk-texts          # своя ветка
# ... правки ...
npm test && npm run build                # то же, что проверит CI
git add -A && git commit -m "Тексты на казахском для карты"
git push -u origin feature/kk-texts
# На GitHub: Compare & pull request → описание → Create pull request
```

Перед сливанием: CI зелёный, кто-то второй посмотрел изменения (вкладка **Files changed**),
сайт после слияния открывается и работает.

## Как протестировать новую версию

- Локально: `npm run build && npm run preview`, открыть http://localhost:4173.
- С телефона в той же Wi-Fi сети: `npm run dev -- --host` и открыть адрес из консоли.
- После слияния в `main`: Render → сервис → вкладка **Events** показывает сборку; через 1–3 минуты
  новая версия на сайте. Хеш коммита виден внизу страницы «Источники».

## Заморозка версии для жюри

Сделать сразу после сдачи проекта (перед оценкой):

1. Убедитесь, что в `main` ровно та версия, которую сдаёте, и сайт работает.
2. Поставьте метку и создайте релиз:
   ```bash
   git switch main && git pull
   git tag -a v1.0-jury -m "Версия, сданная на конкурс"
   git push origin v1.0-jury
   ```
   GitHub → Releases → Draft a new release → тег `v1.0-jury` → Publish.
3. Отключите автодеплой: Render → сервис **youthera-semey** → **Settings** → **Build & Deploy** →
   **Auto-Deploy** → **Off** → Save. (Или в `render.yaml` замените `autoDeployTrigger: commit` на
   `off` — но это само по себе коммит в `main`, поэтому проще через Dashboard.)
4. Проверьте: Render → **Events** — последний деплой соответствует коммиту тега.
5. Дальше можно продолжать работать в ветках и даже сливать в `main` — сайт не изменится, пока
   кто-то вручную не нажмёт **Manual Deploy**. Не нажимайте его до конца оценки.
6. Supabase: на время оценки не меняйте опубликованные записи. Правки делайте с
   `is_published = false`, публикуйте после оценки.

После оценки: Auto-Deploy → **On Commit**, при желании вернуть `autoDeployTrigger: commit`.
