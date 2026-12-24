import { createClient } from '@supabase/supabase-js'
import { supabaseUrl, supabaseAnonKey } from './config'

// Always create a non-null client, using placeholder values when env vars are missing
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
)

// Runtime warning if credentials are not configured
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '⚠️ VITE_SUPABASE_URL and/or VITE_SUPABASE_ANON_KEY are not configured. ' +
    'Supabase features will be disabled until they are set in your .env file.'
  )
}