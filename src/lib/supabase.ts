import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// В браузер попадают только публичные значения: адрес проекта и publishable-ключ.
// Права на чтение и запись ограничены политиками Row Level Security в базе.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabaseConfigured = Boolean(url && key)

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, key!, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'youthera-auth' },
    })
  : null
