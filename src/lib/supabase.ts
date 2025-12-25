import { createClient } from '@supabase/supabase-js';
import { createSupabaseFetch } from './networkUtils';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Use global network utilities for retry logic
const customFetch = createSupabaseFetch({
  maxRetries: 5,
  baseDelay: 2000,
  maxDelay: 15000,
  timeout: 60000,
});

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
  db: {
    schema: 'public',
  },
  global: {
    fetch: customFetch,
  },
});
