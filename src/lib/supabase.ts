/**
 * Доступ к Supabase без тяжёлой библиотеки supabase-js: обычные запросы к REST API (PostgREST).
 * В браузер попадают только публичные значения: адрес проекта и publishable-ключ.
 * Что можно читать и писать, решают политики Row Level Security в базе.
 */
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '')
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabaseConfigured = Boolean(url && key)

/** GET /rest/v1/<table>?select=* — строки таблицы, видимые анонимному посетителю */
export async function selectAll<T = Record<string, unknown>>(table: string, signal?: AbortSignal): Promise<T[]> {
  if (!url || !key) throw new Error('not_configured')
  const r = await fetch(`${url}/rest/v1/${table}?select=*`, { headers: { apikey: key }, signal })
  if (!r.ok) throw new Error(`${table}: HTTP ${r.status}`)
  return (await r.json()) as T[]
}

/** POST /rest/v1/<table> — добавить строку (без чтения обратно) */
export async function insertRow(table: string, row: Record<string, unknown>, signal?: AbortSignal): Promise<void> {
  if (!url || !key) throw new Error('not_configured')
  const r = await fetch(`${url}/rest/v1/${table}`, {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify(row),
    signal,
  })
  if (!r.ok) throw new Error(`${table}: HTTP ${r.status}`)
}
