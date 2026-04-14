import 'react-native-url-polyfill/auto'
declare const require: (name: string) => any
const { createClient } = require('@supabase/supabase-js')

const env = (globalThis as any)?.process?.env ?? {}
const supabaseUrl = (env.EXPO_PUBLIC_SUPABASE_URL || env.SUPABASE_URL) as string
const supabaseAnonKey = (env.EXPO_PUBLIC_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY) as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})
