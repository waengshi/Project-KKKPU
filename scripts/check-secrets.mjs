// Проверка перед публикацией: в файлах под git не должно быть ключей и .env.
// Запуск: npm run check:secrets   (выход с кодом 1, если что-то найдено)
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const files = execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean)
const PATTERNS = [
  [/sb_secret_[A-Za-z0-9_-]{10,}/, 'Supabase secret key'],
  [/eyJhbGciOi[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/, 'JWT (возможно service_role/anon)'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'приватный ключ'],
  [/gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/, 'GitHub token'],
  [/rnd_[A-Za-z0-9]{20,}/, 'Render API key'],
  [/sbp_[a-f0-9]{30,}/, 'Supabase access token'],
]

let problems = 0
for (const f of files) {
  if (/(^|\/)\.env(\.|$)/.test(f) && !f.endsWith('.env.example')) {
    console.error(`✗ ${f}: файл окружения не должен быть в репозитории`); problems++; continue
  }
  if (/\.(png|jpe?g|gif|webp|ico|woff2?|lock)$/.test(f) || f === 'scripts/check-secrets.mjs') continue
  let text
  try { text = readFileSync(f, 'utf8') } catch { continue }
  for (const [re, label] of PATTERNS) {
    if (re.test(text)) { console.error(`✗ ${f}: похоже на ${label}`); problems++ }
  }
}
if (problems) { console.error(`\nНайдено проблем: ${problems}. Уберите секреты до публикации.`); process.exit(1) }
console.log(`✓ Проверено файлов: ${files.length}. Секретов не найдено.`)
