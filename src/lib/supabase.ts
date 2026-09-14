import { createClient } from '@supabase/supabase-js';

// Production Supabase project configuration (Public Client-Side)
const DEFAULT_SUPABASE_URL = 'https://ijopjjhqznggyiwzgoce.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_bEiyoxRI1qpBddh7McHnyQ_pPCJkL0m';

let _url = DEFAULT_SUPABASE_URL;
try {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) {
    _url = import.meta.env.VITE_SUPABASE_URL;
  }
} catch {}

let _anon = DEFAULT_SUPABASE_ANON_KEY;
try {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) {
    _anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
  }
} catch {}

export const SUPABASE_URL = _url;
export const SUPABASE_ANON_KEY = _anon;

// Primary client-side Supabase client using public/anon key only (strictly zero service_role exposure)
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
